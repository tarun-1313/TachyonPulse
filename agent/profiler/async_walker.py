"""Async-aware coroutine await-chain reconstruction with safety bounds."""

import asyncio
from datetime import datetime, timezone
import inspect
from typing import Any, Dict, List, Optional, Set


DEFAULT_MAX_DEPTH = 64


def _get_task_state(task: asyncio.Task) -> str:
    """Return normalized state string for an asyncio.Task."""
    try:
        if task.cancelled():
            return "cancelled"
        if task.done():
            return "done"
        return "pending"
    except Exception:
        return "unknown"


def _extract_coro_metadata(coro: Any) -> Dict[str, Any]:
    """Safely extract function name, filename, and line number from a coroutine/generator."""
    func_name = getattr(coro, "__qualname__", None) or getattr(
        coro, "__name__", type(coro).__name__
    )
    filename = "<unknown>"
    line_number = 0
    awaited_obj = None

    frame = getattr(coro, "cr_frame", None) or getattr(coro, "gi_frame", None)
    if frame is not None:
        filename = frame.f_code.co_filename
        line_number = frame.f_lineno
        if func_name == type(coro).__name__:
            func_name = frame.f_code.co_name
    else:
        code = getattr(coro, "cr_code", None) or getattr(coro, "gi_code", None)
        if code is not None:
            filename = code.co_filename
            line_number = code.co_firstlineno
            func_name = code.co_name

    if hasattr(coro, "cr_await"):
        awaited_obj = coro.cr_await
    elif hasattr(coro, "gi_yieldfrom"):
        awaited_obj = coro.gi_yieldfrom

    return {
        "coro_name": func_name,
        "function_name": func_name.split(".")[-1],
        "filename": filename,
        "line_number": line_number,
        "awaited_obj": awaited_obj,
    }


def walk_coroutine_chain(
    root_coro: Any,
    max_depth: int = DEFAULT_MAX_DEPTH,
) -> List[Dict[str, Any]]:
    """
    Recursively walk cr_await / gi_yieldfrom chains from outer task to awaited leaf.

    Protects against circular references, missing frames, and excessive depth.
    """
    chain: List[Dict[str, Any]] = []
    visited: Set[int] = set()
    current = root_coro
    depth = 0

    while current is not None and depth < max_depth:
        obj_id = id(current)
        if obj_id in visited:
            break
        visited.add(obj_id)

        if not (
            inspect.iscoroutine(current)
            or inspect.isgenerator(current)
            or hasattr(current, "cr_await")
            or hasattr(current, "gi_yieldfrom")
            or hasattr(current, "cr_frame")
        ):
            # Reached a Future / Task / non-frame awaitable leaf
            chain.append(
                {
                    "coro_name": type(current).__name__,
                    "function_name": type(current).__name__,
                    "filename": "<awaitable>",
                    "line_number": 0,
                    "stack_depth": depth,
                    "is_suspended": True,
                }
            )
            break

        meta = _extract_coro_metadata(current)
        chain.append(
            {
                "coro_name": meta["coro_name"],
                "function_name": meta["function_name"],
                "filename": meta["filename"],
                "line_number": meta["line_number"],
                "stack_depth": depth,
                "is_suspended": True,
            }
        )
        current = meta["awaited_obj"]
        depth += 1

    return chain


def collect_async_task_stacks(
    loop: Optional[asyncio.AbstractEventLoop] = None,
    max_depth: int = DEFAULT_MAX_DEPTH,
) -> List[Dict[str, Any]]:
    """
    Enumerate asyncio tasks and reconstruct each task's await chain.

    Safe against tasks completing, cancelling, or disappearing mid-traversal.
    """
    now_iso = datetime.now(timezone.utc).isoformat()
    if loop is None:
        try:
            loop = asyncio.get_running_loop()
        except RuntimeError:
            return []

    try:
        tasks = list(asyncio.all_tasks(loop))
    except RuntimeError:
        # Event loop closed or mutated concurrently
        return []

    try:
        active_task = asyncio.current_task(loop)
    except RuntimeError:
        active_task = None

    samples: List[Dict[str, Any]] = []
    seen_signatures: Set[tuple] = set()

    for task in tasks:
        try:
            state = _get_task_state(task)
            if task is active_task and state == "pending":
                state = "running"

            task_name = task.get_name() if hasattr(task, "get_name") else f"Task-{id(task)}"
            coro = task.get_coro()
            await_chain = walk_coroutine_chain(coro, max_depth=max_depth)

            # Fallback to Task.get_stack() when coroutine has no cr_await chain
            if not await_chain:
                raw_frames = task.get_stack(limit=max_depth)
                for idx, frm in enumerate(raw_frames):
                    await_chain.append(
                        {
                            "coro_name": frm.f_code.co_name,
                            "function_name": frm.f_code.co_name,
                            "filename": frm.f_code.co_filename,
                            "line_number": frm.f_lineno,
                            "stack_depth": idx,
                            "is_suspended": state != "running",
                        }
                    )

            if not await_chain:
                continue

            leaf = await_chain[-1]
            sig = (
                task_name,
                state,
                tuple((f["function_name"], f["line_number"]) for f in await_chain),
            )
            if sig in seen_signatures:
                continue
            seen_signatures.add(sig)

            samples.append(
                {
                    "stack_type": "async_running" if state == "running" else "async_await",
                    "thread_id": None,
                    "thread_name": None,
                    "task_name": task_name,
                    "task_state": state,
                    "function_name": leaf["function_name"],
                    "filename": leaf["filename"],
                    "line_number": leaf["line_number"],
                    "frames": await_chain,
                    "timestamp": now_iso,
                }
            )
        except (RuntimeError, ReferenceError, AttributeError):
            # Task disappeared or was finalized during collection
            continue

    return samples
