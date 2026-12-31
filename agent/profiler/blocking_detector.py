"""Blocking-call & event-loop delay detector combining OS thread sampling + watchdog."""

from datetime import datetime, timezone
import linecache
import sys
import threading
import time
from typing import Any, Dict, List, Optional, Tuple

IDLE_LOOP_FUNCTIONS = {
    "select",
    "poll",
    "_poll",
    "_run_once",
    "run_forever",
    "wait",
    "acquire",
}

PROFILER_INTERNAL_FUNCTIONS = {
    "_patched_run_forever",
    "_patched_close",
    "_collect_async_threadsafe",
    "_on_loop",
    "_sample_loop",
    "_flush_loop",
}


def _is_profiler_frame(function_name: str, filename: str) -> bool:
    """Return True if the frame belongs to TachyonPulse's own profiler/agent."""
    if function_name in PROFILER_INTERNAL_FUNCTIONS:
        return True
    lower_file = filename.replace("\\", "/").lower()
    return (
        lower_file.endswith("/agent/sitecustomize.py")
        or lower_file.endswith("/agent/apm_tracer.py")
        or "/agent/profiler/" in lower_file
    )


def _is_idle_event_loop_frame(function_name: str, filename: str) -> bool:
    """Return True if the frame is asyncio's own idle event-loop polling."""
    lower_file = filename.replace("\\", "/").lower()
    if function_name in IDLE_LOOP_FUNCTIONS and (
        "/asyncio/" in lower_file or "selectors.py" in lower_file or "threading.py" in lower_file
    ):
        return True
    return False


def _extract_frame_stack(top_frame: Any, max_depth: int = 48) -> List[Dict[str, Any]]:
    frames: List[Dict[str, Any]] = []
    cursor = top_frame
    depth = 0
    while cursor is not None and depth < max_depth:
        frames.append(
            {
                "function_name": cursor.f_code.co_name,
                "filename": cursor.f_code.co_filename,
                "line_number": cursor.f_lineno,
            }
        )
        cursor = cursor.f_back
        depth += 1
    frames.reverse()
    return frames


def analyze_event_loop_thread_stack(
    frames: List[Dict[str, Any]],
    observed_duration_ms: float,
    pid: int,
) -> Optional[Dict[str, Any]]:
    """
    Inspect a stalled event-loop thread stack for synchronous blocking calls
    inside async routes.
    """
    if not frames:
        return None

    leaf = frames[-1]
    if _is_idle_event_loop_frame(leaf["function_name"], leaf["filename"]):
        return None
    if _is_profiler_frame(leaf["function_name"], leaf["filename"]):
        return None

    # Identify user/application route frame (exclude stdlib, site-packages, and profiler frames)
    caller: Optional[Dict[str, Any]] = None
    for frame in reversed(frames):
        fname = frame["filename"].replace("\\", "/").lower()
        if (
            "/site-packages/" not in fname
            and "/lib/" not in fname
            and "<" not in fname
            and not _is_profiler_frame(frame["function_name"], frame["filename"])
        ):
            caller = frame
            break

    if caller is None:
        return None

    source_line = linecache.getline(
        caller["filename"], caller["line_number"]
    ).strip()
    if "time.sleep" in source_line:
        blocking_call = "time.sleep"
    elif "sleep(" in source_line or leaf["function_name"] == "sleep":
        blocking_call = "time.sleep"
    elif source_line:
        blocking_call = source_line[:120]
    else:
        blocking_call = leaf["function_name"]

    return {
        "process_id": pid,
        "route": None,
        "function_name": caller["function_name"],
        "blocking_call": blocking_call,
        "filename": caller["filename"],
        "line_number": caller["line_number"],
        "observed_delay_ms": round(observed_duration_ms, 2),
        "severity": "critical" if observed_duration_ms >= 100.0 else "warning",
        "stack_trace": [
            f"{f['function_name']} ({f['filename']}:{f['line_number']})"
            for f in frames[-12:]
        ],
        "detected_at": datetime.now(timezone.utc).isoformat(),
    }


class EventLoopBlockingWatchdog:
    """
    Background OS thread that samples the event-loop thread to detect
    synchronous blocking operations (e.g., time.sleep(0.05) inside async def).
    """

    def __init__(
        self,
        loop_thread_id: int,
        pid: int,
        sample_interval_sec: float = 0.005,
        min_block_ms: float = 25.0,
        on_finding: Optional[Any] = None,
    ) -> None:
        self.loop_thread_id = loop_thread_id
        self.pid = pid
        self.sample_interval_sec = sample_interval_sec
        self.min_block_ms = min_block_ms
        self.on_finding = on_finding
        self._stop_event = threading.Event()
        self._thread: Optional[threading.Thread] = None
        self.findings: List[Dict[str, Any]] = []

    def start(self) -> None:
        if self._thread is not None:
            return
        self._thread = threading.Thread(
            target=self._run,
            name="tachyonpulse-blocking-watchdog",
            daemon=True,
        )
        self._thread.start()

    def stop(self) -> None:
        self._stop_event.set()
        if self._thread is not None:
            self._thread.join(timeout=1.0)

    def _run(self) -> None:
        active_sig: Optional[Tuple[str, int]] = None
        sig_start: float = 0.0
        sig_frames: List[Dict[str, Any]] = []
        reported_for_streak = False

        while not self._stop_event.is_set():
            now = time.perf_counter()
            frames_map = sys._current_frames()
            top = frames_map.get(self.loop_thread_id)

            if top is not None:
                stack = _extract_frame_stack(top)
                if stack:
                    leaf = stack[-1]
                    is_idle = _is_idle_event_loop_frame(
                        leaf["function_name"], leaf["filename"]
                    )
                    sig = (leaf["function_name"], leaf["line_number"])

                    if not is_idle and sig == active_sig:
                        elapsed_ms = (now - sig_start) * 1000.0
                        if elapsed_ms >= 100.0 and not reported_for_streak:
                            finding = analyze_event_loop_thread_stack(
                                sig_frames, elapsed_ms, self.pid
                            )
                            if finding is not None:
                                self.findings.append(finding)
                                if self.on_finding:
                                    self.on_finding(finding)
                                reported_for_streak = True
                    else:
                        if active_sig is not None and not reported_for_streak:
                            elapsed_ms = (now - sig_start) * 1000.0
                            if elapsed_ms >= self.min_block_ms:
                                finding = analyze_event_loop_thread_stack(
                                    sig_frames, elapsed_ms, self.pid
                                )
                                if finding is not None:
                                    self.findings.append(finding)
                                    if self.on_finding:
                                        self.on_finding(finding)
                        active_sig = None if is_idle else sig
                        sig_start = now
                        sig_frames = stack
                        reported_for_streak = False

            self._stop_event.wait(self.sample_interval_sec)
