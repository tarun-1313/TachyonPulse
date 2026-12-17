"""OS thread stack collection using sys._current_frames() and optional py-spy."""

from datetime import datetime, timezone
import logging
import os
from pathlib import Path
import shutil
import subprocess
import sys
import threading
from typing import Any, Dict, List, Optional

logger = logging.getLogger("tachyonpulse.profiler.threads")

MAX_THREAD_STACK_DEPTH = 64


def _frame_to_dict(frame: Any) -> Dict[str, Any]:
    """Extract normalized function metadata from a Python frame."""
    code = frame.f_code
    return {
        "function_name": code.co_name,
        "filename": code.co_filename,
        "line_number": frame.f_lineno,
    }


def collect_os_thread_stacks(
    max_depth: int = MAX_THREAD_STACK_DEPTH,
    exclude_thread_ids: Optional[set] = None,
) -> List[Dict[str, Any]]:
    """
    Capture live OS thread call stacks inside the current Python interpreter.

    Returns a list of normalized thread stack samples ordered from root to leaf.
    """
    now_iso = datetime.now(timezone.utc).isoformat()
    thread_names = {t.ident: t.name for t in threading.enumerate() if t.ident is not None}
    frames_by_tid = sys._current_frames()
    excluded = exclude_thread_ids or set()
    samples: List[Dict[str, Any]] = []

    for tid, top_frame in frames_by_tid.items():
        if tid in excluded:
            continue

        stack: List[Dict[str, Any]] = []
        cursor = top_frame
        depth = 0
        while cursor is not None and depth < max_depth:
            stack.append(_frame_to_dict(cursor))
            cursor = cursor.f_back
            depth += 1

        # Reverse so index 0 is the thread entry point and -1 is the active leaf frame
        stack.reverse()
        if not stack:
            continue

        leaf = stack[-1]
        samples.append(
            {
                "stack_type": "os_thread",
                "thread_id": str(tid),
                "thread_name": thread_names.get(tid, f"Thread-{tid}"),
                "task_name": None,
                "function_name": leaf["function_name"],
                "filename": leaf["filename"],
                "line_number": leaf["line_number"],
                "frames": stack,
                "timestamp": now_iso,
            }
        )

    return samples


def try_pyspy_dump(pid: int, timeout_seconds: float = 3.0) -> Dict[str, Any]:
    """
    Attempt external OS thread dump via py-spy when available and supported.

    Gracefully handles missing binary, permission errors, and unsupported
    Python ABI versions (e.g. Python 3.14 on Windows).
    """
    pyspy_bin = shutil.which("py-spy")
    if not pyspy_bin:
        candidate = Path(sys.executable).parent / "py-spy.exe"
        if candidate.exists():
            pyspy_bin = str(candidate)

    if not pyspy_bin:
        return {
            "supported": False,
            "error": "py-spy binary not found in PATH or virtual environment.",
            "output": "",
        }

    try:
        proc = subprocess.run(
            [pyspy_bin, "dump", "--pid", str(pid)],
            capture_output=True,
            text=True,
            timeout=timeout_seconds,
        )
        if proc.returncode == 0:
            return {"supported": True, "error": None, "output": proc.stdout}
        return {
            "supported": False,
            "error": (proc.stderr or proc.stdout).strip() or f"py-spy exited with {proc.returncode}",
            "output": "",
        }
    except PermissionError as exc:
        return {"supported": False, "error": f"Permission denied: {exc}", "output": ""}
    except subprocess.TimeoutExpired:
        return {"supported": False, "error": "py-spy dump timed out.", "output": ""}
    except OSError as exc:
        return {"supported": False, "error": f"OS error running py-spy: {exc}", "output": ""}
