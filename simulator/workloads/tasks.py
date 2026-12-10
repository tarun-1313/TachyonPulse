"""Safe, bounded workload functions for CPU, memory, asyncio, and blocking tests."""

import asyncio
import gc
import math
import time
from typing import Dict, List

MAX_RETAINED_MB = 128
_retained_buffers: List[bytearray] = []


def run_normal_workload() -> Dict[str, object]:
    """Execute a lightweight deterministic calculation."""
    start = time.perf_counter()
    total = sum(i * i for i in range(1, 1001))
    elapsed = time.perf_counter() - start
    return {
        "workload": "normal",
        "result": total,
        "duration_seconds": round(elapsed, 6),
    }


def run_cpu_workload(duration_seconds: float) -> Dict[str, object]:
    """Perform bounded CPU-intensive math until duration_seconds elapses."""
    start = time.perf_counter()
    iterations = 0
    acc = 0.0
    while (time.perf_counter() - start) < duration_seconds:
        # Small inner batch so we check the clock frequently and respect the cap.
        for i in range(1, 500):
            acc += math.sqrt(i) * math.sin(i)
        iterations += 500

    elapsed = time.perf_counter() - start
    return {
        "workload": "cpu",
        "requested_duration_seconds": duration_seconds,
        "actual_duration_seconds": round(elapsed, 4),
        "iterations": iterations,
        "checksum": round(acc, 4),
    }


def get_retained_memory_mb() -> int:
    """Return total megabytes currently retained in the simulator buffer pool."""
    return sum(len(buf) for buf in _retained_buffers) // (1024 * 1024)


def run_memory_workload(size_mb: int, persist: bool = False) -> Dict[str, object]:
    """Allocate a bounded memory block and optionally retain it within safe limits."""
    current_mb = get_retained_memory_mb()
    if persist and (current_mb + size_mb) > MAX_RETAINED_MB:
        raise ValueError(
            f"Retaining {size_mb} MB would exceed the {MAX_RETAINED_MB} MB safety cap "
            f"(currently retaining {current_mb} MB)."
        )

    byte_count = size_mb * 1024 * 1024
    buffer = bytearray(byte_count)
    # Touch one byte per 4KB page so memory is genuinely committed.
    for offset in range(0, byte_count, 4096):
        buffer[offset] = 1

    if persist:
        _retained_buffers.append(buffer)
        retained_mb = get_retained_memory_mb()
        released = False
    else:
        del buffer
        gc.collect()
        retained_mb = get_retained_memory_mb()
        released = True

    return {
        "workload": "memory",
        "allocated_mb": size_mb,
        "released": released,
        "retained_mb": retained_mb,
        "max_retained_mb": MAX_RETAINED_MB,
    }


def release_retained_memory() -> Dict[str, object]:
    """Release all retained memory buffers and run garbage collection."""
    released_mb = get_retained_memory_mb()
    _retained_buffers.clear()
    gc.collect()
    return {
        "workload": "memory_release",
        "released_mb": released_mb,
        "retained_mb": get_retained_memory_mb(),
    }


async def _async_worker(task_id: int, delay_seconds: float) -> Dict[str, object]:
    """Simulate a single asynchronous I/O-bound task."""
    await asyncio.sleep(delay_seconds)
    return {"task_id": task_id, "slept_seconds": delay_seconds}


async def run_async_workload(tasks: int, delay_seconds: float) -> Dict[str, object]:
    """Run multiple asyncio tasks concurrently using asyncio.gather."""
    start = time.perf_counter()
    results = await asyncio.gather(
        *(_async_worker(i + 1, delay_seconds) for i in range(tasks))
    )
    elapsed = time.perf_counter() - start
    return {
        "workload": "async",
        "tasks_executed": len(results),
        "per_task_delay_seconds": delay_seconds,
        "total_duration_seconds": round(elapsed, 4),
    }


def run_blocking_workload(duration_seconds: float) -> Dict[str, object]:
    """Intentionally block the calling thread for a bounded duration."""
    start = time.perf_counter()
    time.sleep(duration_seconds)
    elapsed = time.perf_counter() - start
    return {
        "workload": "blocking",
        "warning": "Intentional event-loop blocking demonstration for profiler testing.",
        "requested_duration_seconds": duration_seconds,
        "actual_duration_seconds": round(elapsed, 4),
    }
