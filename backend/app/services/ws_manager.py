"""Bounded WebSocket subscription manager for live profiling sample streaming."""

import asyncio
from collections import defaultdict
import logging
import threading
from typing import Any, Dict, Optional, Set

logger = logging.getLogger(__name__)

MAX_QUEUE_SIZE = 32


class _ClientSubscription:
    """Represents a single WebSocket subscriber with a bounded outgoing queue."""

    def __init__(self, session_id: int) -> None:
        self.session_id = session_id
        self.queue: asyncio.Queue[Dict[str, Any]] = asyncio.Queue(maxsize=MAX_QUEUE_SIZE)


class ProfilingWebSocketManager:
    """
    Manages WebSocket subscriptions per profiling session with bounded queues,
    backpressure handling, and monotonic sequence numbers.
    """

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._subscriptions: Dict[int, Set[_ClientSubscription]] = defaultdict(set)
        self._sequences: Dict[int, int] = defaultdict(int)
        self._loop: Optional[asyncio.AbstractEventLoop] = None

    def set_loop(self, loop: asyncio.AbstractEventLoop) -> None:
        """Store the running ASGI event loop for sync-to-async broadcasts."""
        self._loop = loop

    def next_sequence(self, session_id: int) -> int:
        """Return the next monotonic sequence number for a session."""
        with self._lock:
            self._sequences[session_id] += 1
            return self._sequences[session_id]

    def subscribe(self, session_id: int) -> _ClientSubscription:
        """Register a new subscriber for a profiling session."""
        try:
            self._loop = asyncio.get_running_loop()
        except RuntimeError:
            pass
        sub = _ClientSubscription(session_id)
        with self._lock:
            self._subscriptions[session_id].add(sub)
        return sub

    def unsubscribe(self, sub: _ClientSubscription) -> None:
        """Remove a subscriber and clean up empty session buckets."""
        with self._lock:
            subs = self._subscriptions.get(sub.session_id)
            if subs and sub in subs:
                subs.discard(sub)
            if subs is not None and len(subs) == 0:
                self._subscriptions.pop(sub.session_id, None)

    def subscriber_count(self, session_id: int) -> int:
        """Return active WebSocket subscriber count for a session."""
        with self._lock:
            return len(self._subscriptions.get(session_id, set()))

    def _enqueue_for_session(self, session_id: int, message: Dict[str, Any]) -> None:
        """Push a message to all session subscribers using drop-oldest backpressure."""
        with self._lock:
            subs = list(self._subscriptions.get(session_id, set()))
        for sub in subs:
            if sub.queue.full():
                try:
                    sub.queue.get_nowait()
                except asyncio.QueueEmpty:
                    pass
            try:
                sub.queue.put_nowait(message)
            except asyncio.QueueFull:
                pass

    def publish_from_sync(self, session_id: int, message: Dict[str, Any]) -> None:
        """
        Thread-safe broadcast callable from synchronous FastAPI routes.
        Never blocks the caller if no clients are connected or if a client is slow.
        """
        with self._lock:
            has_subs = bool(self._subscriptions.get(session_id))
            loop = self._loop
        if not has_subs:
            return

        if loop is not None and loop.is_running():
            loop.call_soon_threadsafe(self._enqueue_for_session, session_id, message)
        else:
            self._enqueue_for_session(session_id, message)


ws_manager = ProfilingWebSocketManager()
