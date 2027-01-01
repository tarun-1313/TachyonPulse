"""
One-shot hung-process thread & coroutine traceback collector and Python runtime
compatibility inspector for TachyonPulse.
"""

from __future__ import annotations

import asyncio
from datetime import datetime, timezone
import linecache
import os
import platform
import sys
import threading
import time
import traceback
from typing import Any, Dict, List, Optional, Set


def get_profiler_capabilities() -> Dict[str, Any]:
    """
    Report actual verified Python interpreter profiling capabilities.
    Never claims unsupported native or Python 3.15 APIs unless present.
    """
    vi = sys.version_info
    version_str = platform.python_version()
    has_monitoring = hasattr(sys, "monitoring")
    has_current_frames = hasattr(sys, "_current_frames")
    has_async_tasks = hasattr(asyncio, "all_tasks")

    if vi >= (3, 15):
        py315_status = "running_3_15_interpreter"
    else:
        py315_status = (
            "untested_on_3_15_interpreter (current runtime is "
            f"{version_str}; PEP 799/3.15 sampling requires a Python 3.15 runtime)"
        )

    return {
        "python_version": version_str,
        "version_tuple": [vi.major, vi.minor, vi.micro],
        "supported_versions": ["3.11", "3.12", "3.13", "3.14"],
        "has_sys_current_frames": has_current_frames,
        "has_sys_monitoring": has_monitoring,
        "has_asyncio_all_tasks": has_async_tasks,
        "stack_visibility": "python_frames_only",
        "supports_native_c_frames": False,
        "python_315_compatibility": py315_status,
    }


def _safe_code_line(filename: str, line_number: int) -> str:
    try:
        line = linecache.getline(filename, line_number).strip()
        return line[:180]
    except Exception:
        return ""


def _collect_thread_tracebacks(
    exclude_thread_ids: Optional[Set[int]] = None,
    max_depth: int = 48,
) -> List[Dict[str, Any]]:
    """Capture current Python call stacks for all live OS threads."""
    excluded = exclude_thread_ids or set()
    thread_meta = {t.ident: t for t in threading.enumerate() if t.ident is not None}
    raw_frames = sys._current_frames() if hasattr(sys, "_current_frames") else {}
    results: List[Dict[str, Any]] = []

    for tid, top_frame in list(raw_frames.items()):
        t_obj = thread_meta.get(tid)
        t_name = t_obj.name if t_obj else f"Thread-{tid}"
        is_profiler = tid in excluded or t_name.startswith("tachyonpulse-")

        extracted = traceback.extract_stack(top_frame, limit=max_depth)
        frames = [
            {
                "function_name": f.name,
                "filename": f.filename,
                "line_number": f.lineno,
                "code_line": (f.line or _safe_code_line(f.filename, f.lineno))[:180],
            }
            for f in extracted
        ]
        results.append(
            {
                "thread_id": str(tid),
                "thread_name": t_name,
                "is_daemon": bool(t_obj.daemon) if t_obj else False,
                "is_profiler_thread": is_profiler,
                "frames": frames,
            }
        )
    return results


def _walk_coro_chain(coro_obj: Any, max_depth: int = 32) -> List[Dict[str, Any]]:
    """Safely walk cr_await / gi_yieldfrom chains without mutating or looping."""
    chain: List[Dict[str, Any]] = []
    seen: Set[int] = set()
    cursor = coro_obj
    depth = 0
    while cursor is not None and depth < max_depth:
        obj_id = id(cursor)
        if obj_id in seen:
            break
        seen.add(obj_id)

        frame = getattr(cursor, "cr_frame", None) or getattr(cursor, "gi_frame", None)
        code = getattr(cursor, "cr_code", None) or getattr(cursor, "gi_code", None)
        if frame is not None:
            fn_name = frame.f_code.co_name
            fname = frame.f_code.co_filename
            lineno = frame.f_lineno
            state = "suspended" if depth > 0 else "active_or_waiting"
        elif code is not None:
            fn_name = code.co_name
            fname = code.co_filename
            lineno = code.co_firstlineno
            state = "suspended"
        else:
            break

        chain.append(
            {
                "coro_name": getattr(cursor, "__qualname__", fn_name),
                "function_name": fn_name,
                "filename": fname,
                "line_number": lineno,
                "state": state,
                "code_line": _safe_code_line(fname, lineno),
            }
        )
        cursor = getattr(cursor, "cr_await", None) or getattr(cursor, "gi_yieldfrom", None)
        depth += 1
    return chain


def _collect_coroutine_tracebacks(
    loop: Optional[asyncio.AbstractEventLoop] = None,
    max_depth: int = 32,
) -> List[Dict[str, Any]]:
    """
    Collect asyncio Task stacks & await chains safely.
    If called from a background thread while the event loop is blocked,
    best-effort snapshots `asyncio.all_tasks(loop)` safely without blocking.
    """
    if loop is None or loop.is_closed():
        return []

    coroutines: List[Dict[str, Any]] = []
    try:
        tasks = list(asyncio.all_tasks(loop))
    except Exception:
        return []

    for task in tasks[:100]:
        try:
            t_name = task.get_name() if hasattr(task, "get_name") else "Task"
            if task.cancelled():
                t_state = "cancelled"
            elif task.done():
                t_state = "done"
            else:
                t_state = "suspended"

            stack_frames: List[Dict[str, Any]] = []
            try:
                for fr in task.get_stack(limit=max_depth):
                    stack_frames.append(
                        {
                            "function_name": fr.f_code.co_name,
                            "filename": fr.f_code.co_filename,
                            "line_number": fr.f_lineno,
                            "code_line": _safe_code_line(fr.f_code.co_filename, fr.f_lineno),
                        }
                    )
            except Exception:
                pass

            coro = task.get_coro() if hasattr(task, "get_coro") else None
            await_chain = _walk_coro_chain(coro, max_depth=max_depth) if coro is not None else []
            coro_name = (
                getattr(coro, "__qualname__", None)
                or getattr(coro, "__name__", None)
                or t_name
            )
            coroutines.append(
                {
                    "task_id": str(id(task)),
                    "task_name": t_name,
                    "coro_name": str(coro_name),
                    "task_state": t_state,
                    "stack_frames": stack_frames,
                    "await_chain": await_chain,
                }
            )
        except Exception:
            continue
    return coroutines


def collect_hung_process_dump(
    loop: Optional[asyncio.AbstractEventLoop] = None,
    exclude_thread_ids: Optional[Set[int]] = None,
    max_depth: int = 48,
) -> Dict[str, Any]:
    """Capture a bounded one-shot thread + coroutine diagnostic snapshot."""
    t0 = time.perf_counter()
    threads = _collect_thread_tracebacks(
        exclude_thread_ids=exclude_thread_ids,
        max_depth=max_depth,
    )
    coroutines = _collect_coroutine_tracebacks(loop=loop, max_depth=min(max_depth, 32))
    duration_ms = round((time.perf_counter() - t0) * 1000.0, 2)
    return {
        "process_id": os.getpid(),
        "captured_at": datetime.now(timezone.utc).isoformat(),
        "collection_duration_ms": duration_ms,
        "threads": threads,
        "coroutines": coroutines,
        "metadata": {
            "capabilities": get_profiler_capabilities(),
            "loop_attached": loop is not None and not loop.is_closed(),
        },
    }
