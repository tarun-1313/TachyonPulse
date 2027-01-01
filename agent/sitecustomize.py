"""
Zero-code-modification sitecustomize hook for TachyonPulse.

Activates ONLY when TACHYONPULSE_PROFILE=1 is set in the environment.
Supports:
- lightweight: minimal CPU/memory/thread telemetry (<2% overhead), dynamically
  upgrades when a UI profiling session is started for this agent.
- async_aware: full OS thread + thread-safe asyncio await-chain + blocking-call detection.
- standard: OS thread stack sampling.
"""

import asyncio
import atexit
from collections import deque
import http.client
import json
import logging
import os
from pathlib import Path
import platform
import socket
import sys
import threading
import time
from typing import Any, Deque, Dict, List, Optional, Set
from urllib.parse import quote, urlparse

if os.getenv("TACHYONPULSE_PROFILE") == "1":
    _AGENT_DIR = Path(__file__).resolve().parent
    if str(_AGENT_DIR) not in sys.path:
        sys.path.insert(0, str(_AGENT_DIR))

    import psutil

    logger = logging.getLogger("tachyonpulse.profiler")
    if not logger.handlers:
        _handler = logging.StreamHandler()
        _handler.setFormatter(
            logging.Formatter(
                "%(asctime)s | %(levelname)s | %(name)s | %(message)s"
            )
        )
        logger.addHandler(_handler)
        logger.setLevel(logging.INFO)
        logger.propagate = False

    class _InProcessProfiler:
        """Low-overhead in-process profiler with thread-safe async inspection and clean shutdown."""

        def __init__(self) -> None:
            self.backend_url = os.getenv(
                "TACHYONPULSE_BACKEND_URL", "http://127.0.0.1:8000"
            ).rstrip("/")
            self.token = os.getenv("AGENT_API_KEY", "tachyon-dev-agent-key")
            self.mode = os.getenv("TACHYONPULSE_MODE", "lightweight")
            self._active_mode = self.mode
            self.agent_name = os.getenv(
                "TACHYONPULSE_AGENT_NAME",
                f"inproc-{socket.gethostname()}-{os.getpid()}",
            )
            self.sample_interval = float(
                os.getenv("TACHYONPULSE_SAMPLE_INTERVAL", "0.25")
            )
            self.flush_interval = float(
                os.getenv("TACHYONPULSE_FLUSH_INTERVAL", "2.0")
            )
            self._pinned_session_id: Optional[int] = (
                int(os.getenv("TACHYONPULSE_SESSION_ID"))
                if os.getenv("TACHYONPULSE_SESSION_ID")
                else None
            )
            self.session_id: Optional[int] = self._pinned_session_id

            self._sample_buffer: Deque[Dict[str, Any]] = deque(maxlen=2000)
            self._finding_buffer: Deque[Dict[str, Any]] = deque(maxlen=200)
            self._lock = threading.Lock()
            self._stop_event = threading.Event()
            self._started = False
            self._registered = False
            self._sampler_started = False
            self._watchdog_started = False
            self._sampling_enabled = self.mode in {"async_aware", "standard"}
            self._loop: Optional[asyncio.AbstractEventLoop] = None
            self._loop_thread_id: Optional[int] = None
            self._watchdog: Optional[Any] = None
            self._sampler_thread: Optional[threading.Thread] = None
            self._flusher_thread: Optional[threading.Thread] = None
            self._profiler_thread_ids: Set[int] = set()
            self._last_flush_err_log = 0.0
            self._proc = psutil.Process(os.getpid())
            self._proc.cpu_percent(interval=None)

            parsed = urlparse(self.backend_url)
            self._backend_host = parsed.hostname or "127.0.0.1"
            self._backend_port = parsed.port or 80

            logger.info(
                "Profiler initialized (agent=%s, mode=%s, backend=%s)",
                self.agent_name,
                self.mode,
                self.backend_url,
            )

        def _post_json(self, path: str, payload: Dict[str, Any]) -> None:
            conn = http.client.HTTPConnection(
                self._backend_host, self._backend_port, timeout=3.0
            )
            try:
                body = json.dumps(payload).encode("utf-8")
                conn.request(
                    "POST",
                    path,
                    body=body,
                    headers={
                        "Content-Type": "application/json",
                        "X-Agent-Token": self.token,
                    },
                )
                resp = conn.getresponse()
                resp.read()
            finally:
                conn.close()

        def _get_json(self, path: str) -> Any:
            conn = http.client.HTTPConnection(
                self._backend_host, self._backend_port, timeout=3.0
            )
            try:
                conn.request(
                    "GET",
                    path,
                    headers={"X-Agent-Token": self.token},
                )
                resp = conn.getresponse()
                raw = resp.read()
                if resp.status != 200:
                    return None
                return json.loads(raw.decode("utf-8"))
            finally:
                conn.close()

        def _ensure_watchdog_started(self) -> None:
            if self._watchdog_started or self._loop_thread_id is None:
                return
            from profiler.blocking_detector import EventLoopBlockingWatchdog

            self._watchdog = EventLoopBlockingWatchdog(
                loop_thread_id=self._loop_thread_id,
                pid=os.getpid(),
                sample_interval_sec=0.01,
                min_block_ms=25.0,
                on_finding=self._enqueue_finding,
            )
            self._watchdog.start()
            if self._watchdog._thread and self._watchdog._thread.ident:
                self._profiler_thread_ids.add(self._watchdog._thread.ident)
            self._watchdog_started = True
            logger.info("EventLoopBlockingWatchdog started for loop_tid=%s", self._loop_thread_id)

        def _ensure_sampler_started(self) -> None:
            if self._sampler_started:
                return
            self._sampler_started = True
            self._sampler_thread = threading.Thread(
                target=self._sample_loop,
                name="tachyonpulse-stack-sampler",
                daemon=True,
            )
            self._sampler_thread.start()
            logger.info("Stack sampler thread started (interval=%.2fs)", self.sample_interval)

        def attach_loop(self, loop: asyncio.AbstractEventLoop) -> None:
            with self._lock:
                if self._started:
                    return
                self._started = True
                self._stop_event.clear()
                self._loop = loop
                self._loop_thread_id = threading.get_ident()

            if self.mode == "async_aware":
                self._ensure_watchdog_started()
                self._ensure_sampler_started()
            elif self.mode == "standard":
                self._ensure_sampler_started()

            self._flusher_thread = threading.Thread(
                target=self._flush_loop,
                name="tachyonpulse-telemetry-flusher",
                daemon=True,
            )
            self._flusher_thread.start()
            logger.info("Profiler attached to asyncio loop (tid=%s)", self._loop_thread_id)

        def shutdown(self) -> None:
            """Cleanly stop all background profiler threads and watchdog."""
            if not self._started:
                return
            self._stop_event.set()
            if self._watchdog is not None:
                try:
                    self._watchdog.stop()
                except Exception as exc:
                    logger.warning("Error stopping watchdog: %s", exc)
            for t in (self._sampler_thread, self._flusher_thread):
                if t is not None and t.is_alive() and t.ident != threading.get_ident():
                    t.join(timeout=1.0)
            self._started = False
            logger.info("Profiler shutdown complete (agent=%s)", self.agent_name)

        def _enqueue_finding(self, finding: Dict[str, Any]) -> None:
            with self._lock:
                self._finding_buffer.append(finding)

        def _collect_async_threadsafe(self) -> List[Dict[str, Any]]:
            """
            Schedule async task introspection onto the event loop's own thread
            with a bounded 50ms wait so asyncio internals are never mutated cross-thread
            and a blocked event loop never stalls the sampler.
            """
            loop = self._loop
            if loop is None or loop.is_closed():
                return []

            from profiler.async_walker import collect_async_task_stacks

            result_holder: List[Dict[str, Any]] = []
            done_evt = threading.Event()

            def _on_loop() -> None:
                try:
                    if not loop.is_closed():
                        result_holder.extend(collect_async_task_stacks(loop))
                except Exception as exc:
                    logger.debug("Async task inspection warning: %s", exc)
                finally:
                    done_evt.set()

            try:
                loop.call_soon_threadsafe(_on_loop)
            except RuntimeError:
                return []

            done_evt.wait(timeout=0.05)
            return result_holder

        def _sample_loop(self) -> None:
            from profiler.thread_sampler import collect_os_thread_stacks

            tid = threading.get_ident()
            self._profiler_thread_ids.add(tid)

            while not self._stop_event.is_set():
                if self._sampling_enabled:
                    try:
                        exclude = set(self._profiler_thread_ids) | {tid}
                        os_samples = collect_os_thread_stacks(
                            exclude_thread_ids=exclude
                        )
                        async_samples: List[Dict[str, Any]] = []
                        if self._active_mode == "async_aware":
                            async_samples = self._collect_async_threadsafe()
                        with self._lock:
                            for item in os_samples + async_samples:
                                self._sample_buffer.append(item)
                    except Exception as exc:
                        logger.warning("Stack sample collection error: %s", exc)
                self._stop_event.wait(self.sample_interval)

        def _sync_active_session(self) -> None:
            """Check backend for a UI-started or stopped profiling session."""
            if self._pinned_session_id is not None:
                return
            try:
                encoded_name = quote(self.agent_name, safe="")
                active = self._get_json(
                    f"/api/v1/profiling/sessions/active?agent_name={encoded_name}"
                )
                if active and isinstance(active, dict) and active.get("id"):
                    new_sid = int(active["id"])
                    if new_sid != self.session_id:
                        logger.info("Attached to profiling session #%s (%s)", new_sid, active.get("profiling_mode"))
                    self.session_id = new_sid
                    self._active_mode = active.get("profiling_mode", "async_aware")
                    self._sampling_enabled = True
                    self._ensure_sampler_started()
                    if self._active_mode == "async_aware":
                        self._ensure_watchdog_started()
                else:
                    if self.session_id is not None:
                        logger.info("Profiling session #%s completed", self.session_id)
                    self.session_id = None
                    self._active_mode = self.mode
                    self._sampling_enabled = self.mode in {"async_aware", "standard"}
            except Exception as exc:
                logger.debug("Session sync check skipped: %s", exc)

        def _ensure_registered(self) -> None:
            if self._registered:
                return
            try:
                self._post_json(
                    "/api/v1/agents/register",
                    {
                        "name": self.agent_name,
                        "hostname": socket.gethostname(),
                        "python_version": platform.python_version(),
                        "pid": os.getpid(),
                    },
                )
                self._registered = True
                logger.info("Agent registered with backend (%s)", self.agent_name)
            except Exception as exc:
                now = time.monotonic()
                if now - self._last_flush_err_log > 15.0:
                    logger.warning("Agent registration pending (%s): %s", self.backend_url, exc)
                    self._last_flush_err_log = now

        def _flush_loop(self) -> None:
            tid = threading.get_ident()
            self._profiler_thread_ids.add(tid)
            self._ensure_registered()

            while not self._stop_event.wait(self.flush_interval):
                try:
                    self._ensure_registered()
                    self._sync_active_session()

                    cpu = self._proc.cpu_percent(interval=None)
                    mem_mb = self._proc.memory_info().rss / (1024 * 1024)
                    self._post_json(
                        "/api/v1/agents/metrics",
                        {
                            "agent_name": self.agent_name,
                            "cpu_percent": round(float(cpu), 2),
                            "memory_mb": round(mem_mb, 2),
                            "thread_count": int(self._proc.num_threads()),
                            "event_loop_delay_ms": None,
                        },
                    )

                    if self._sampling_enabled or len(self._sample_buffer) > 0:
                        with self._lock:
                            samples_batch = list(self._sample_buffer)
                            self._sample_buffer.clear()
                            findings_batch = list(self._finding_buffer)
                            self._finding_buffer.clear()

                        if samples_batch and (
                            self.session_id is not None or self.mode == "async_aware"
                        ):
                            self._post_json(
                                "/api/v1/profiling/samples",
                                {
                                    "agent_name": self.agent_name,
                                    "session_id": self.session_id,
                                    "process_id": os.getpid(),
                                    "profiling_mode": self._active_mode,
                                    "samples": samples_batch,
                                },
                            )

                        for finding in findings_batch:
                            self._post_json(
                                "/api/v1/profiling/findings",
                                {
                                    "agent_name": self.agent_name,
                                    "session_id": self.session_id,
                                    **finding,
                                },
                            )

                    try:
                        from apm_tracer import pop_completed_traces
                        for trace_item in pop_completed_traces():
                            trace_item.setdefault("agent_name", self.agent_name)
                            self._post_json("/api/v1/apm/traces", trace_item)
                    except Exception:
                        pass

                    try:
                        encoded_name = quote(self.agent_name, safe="")
                        pending = self._get_json(
                            f"/api/v1/profiling/hung-snapshots/pending?agent_name={encoded_name}"
                        )
                        if pending and isinstance(pending, dict) and pending.get("id"):
                            from profiler.hung_dump import collect_hung_process_dump

                            dump = collect_hung_process_dump(
                                loop=self._loop,
                                exclude_thread_ids=self._profiler_thread_ids,
                            )
                            self._post_json(
                                "/api/v1/profiling/hung-snapshots",
                                {
                                    "snapshot_id": pending["id"],
                                    "agent_name": self.agent_name,
                                    "process_id": dump["process_id"],
                                    "threads": dump["threads"],
                                    "coroutines": dump["coroutines"],
                                    "collection_duration_ms": dump["collection_duration_ms"],
                                    "metadata": dump["metadata"],
                                },
                            )
                    except Exception as exc:
                        logger.debug("Hung snapshot check warning: %s", exc)
                except Exception as exc:
                    now = time.monotonic()
                    if now - self._last_flush_err_log > 15.0:
                        logger.warning("Telemetry flush failed: %s", exc)
                        self._last_flush_err_log = now

    _profiler = _InProcessProfiler()
    _orig_run_forever = asyncio.BaseEventLoop.run_forever
    _orig_close = asyncio.BaseEventLoop.close

    def _patched_run_forever(self: asyncio.BaseEventLoop, *args: Any, **kwargs: Any) -> Any:
        _profiler.attach_loop(self)
        return _orig_run_forever(self, *args, **kwargs)

    def _patched_close(self: asyncio.BaseEventLoop, *args: Any, **kwargs: Any) -> Any:
        _profiler.shutdown()
        return _orig_close(self, *args, **kwargs)

    asyncio.BaseEventLoop.run_forever = _patched_run_forever  # type: ignore[method-assign]
    asyncio.BaseEventLoop.close = _patched_close  # type: ignore[method-assign]
    atexit.register(_profiler.shutdown)
