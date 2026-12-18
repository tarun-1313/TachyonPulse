"""
Zero-code-modification sitecustomize hook for TachyonPulse.

Activates ONLY when TACHYONPULSE_PROFILE=1 is set in the environment.
Supports:
- lightweight: minimal CPU/memory/thread telemetry (<2% overhead), dynamically
  upgrades when a UI profiling session is started for this agent.
- async_aware: full OS thread + asyncio await-chain + blocking-call detection.
- standard: OS thread stack sampling.
"""

import asyncio
from collections import deque
import http.client
import json
import os
from pathlib import Path
import platform
import socket
import sys
import threading
import time
from typing import Any, Deque, Dict, List, Optional
from urllib.parse import quote, urlparse

if os.getenv("TACHYONPULSE_PROFILE") == "1":
    _AGENT_DIR = Path(__file__).resolve().parent
    if str(_AGENT_DIR) not in sys.path:
        sys.path.insert(0, str(_AGENT_DIR))

    import psutil

    class _InProcessProfiler:
        """Low-overhead in-process profiler with bounded buffers and dynamic session attach."""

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
            self._started = False
            self._registered = False
            self._sampler_started = False
            self._watchdog_started = False
            self._sampling_enabled = self.mode == "async_aware" or self.mode == "standard"
            self._loop: Optional[asyncio.AbstractEventLoop] = None
            self._loop_thread_id: Optional[int] = None
            self._watchdog: Optional[Any] = None
            self._proc = psutil.Process(os.getpid())
            self._proc.cpu_percent(interval=None)

            parsed = urlparse(self.backend_url)
            self._backend_host = parsed.hostname or "127.0.0.1"
            self._backend_port = parsed.port or 80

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
                sample_interval_sec=0.005,
                min_block_ms=25.0,
                on_finding=self._enqueue_finding,
            )
            self._watchdog.start()
            self._watchdog_started = True

        def _ensure_sampler_started(self) -> None:
            if self._sampler_started:
                return
            self._sampler_started = True
            sampler = threading.Thread(
                target=self._sample_loop,
                name="tachyonpulse-stack-sampler",
                daemon=True,
            )
            sampler.start()

        def attach_loop(self, loop: asyncio.AbstractEventLoop) -> None:
            if self._started:
                return
            self._started = True
            self._loop = loop
            self._loop_thread_id = threading.get_ident()

            if self.mode == "async_aware":
                self._ensure_watchdog_started()
                self._ensure_sampler_started()
            elif self.mode == "standard":
                self._ensure_sampler_started()

            flusher = threading.Thread(
                target=self._flush_loop,
                name="tachyonpulse-telemetry-flusher",
                daemon=True,
            )
            flusher.start()

        def _enqueue_finding(self, finding: Dict[str, Any]) -> None:
            with self._lock:
                self._finding_buffer.append(finding)

        def _sample_loop(self) -> None:
            from profiler.async_walker import collect_async_task_stacks
            from profiler.thread_sampler import collect_os_thread_stacks

            exclude = {threading.get_ident()}
            while True:
                if self._sampling_enabled:
                    try:
                        os_samples = collect_os_thread_stacks(
                            exclude_thread_ids=exclude
                        )
                        async_samples: List[Dict[str, Any]] = []
                        if (
                            self._active_mode == "async_aware"
                            and self._loop is not None
                            and not self._loop.is_closed()
                        ):
                            async_samples = collect_async_task_stacks(self._loop)
                        with self._lock:
                            for item in os_samples + async_samples:
                                self._sample_buffer.append(item)
                    except Exception:
                        pass
                time.sleep(self.sample_interval)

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
                    self.session_id = int(active["id"])
                    self._active_mode = active.get("profiling_mode", "async_aware")
                    self._sampling_enabled = True
                    self._ensure_sampler_started()
                    if self._active_mode == "async_aware":
                        self._ensure_watchdog_started()
                else:
                    self.session_id = None
                    self._active_mode = self.mode
                    self._sampling_enabled = self.mode in {"async_aware", "standard"}
            except Exception:
                pass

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
            except Exception:
                pass

        def _flush_loop(self) -> None:
            self._ensure_registered()

            while True:
                time.sleep(self.flush_interval)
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
                except Exception:
                    pass

    _profiler = _InProcessProfiler()
    _orig_run_forever = asyncio.BaseEventLoop.run_forever

    def _patched_run_forever(self: asyncio.BaseEventLoop, *args: Any, **kwargs: Any) -> Any:
        _profiler.attach_loop(self)
        return _orig_run_forever(self, *args, **kwargs)

    asyncio.BaseEventLoop.run_forever = _patched_run_forever  # type: ignore[method-assign]
