"""Normal async, concurrent asyncio, and intentional blocking workloads."""

import asyncio
from datetime import datetime, timezone
import time
from typing import Dict


async def run_normal_workload() -> Dict[str, object]:
    """Execute a lightweight asynchronous baseline operation."""
    start = time.perf_counter()
    await asyncio.sleep(0.005)
    total = sum(i * i for i in range(1, 1001))
    elapsed = time.perf_counter() - start
    return {
        "workload": "normal",
        "status": "success",
        "result": total,
        "duration_seconds": round(elapsed, 6),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


async def _async_worker(task_id: int, delay_seconds: float) -> Dict[str, object]:
    """Simulate a single asynchronous I/O-bound task."""
    await asyncio.sleep(delay_seconds)
    return {"task_id": task_id, "status": "completed", "slept_seconds": delay_seconds}


async def run_async_workload(tasks: int, delay_seconds: float) -> Dict[str, object]:
    """Run multiple asyncio tasks concurrently using asyncio.gather."""
    start = time.perf_counter()
    results = await asyncio.gather(
        *(_async_worker(i + 1, delay_seconds) for i in range(tasks))
    )
    elapsed = time.perf_counter() - start
    return {
        "workload": "async",
        "status": "completed",
        "tasks_executed": len(results),
        "per_task_delay_seconds": delay_seconds,
        "total_duration_seconds": round(elapsed, 4),
    }


def run_blocking_workload(duration_seconds: float) -> Dict[str, object]:
    """Intentionally block the calling event-loop thread for a bounded duration."""
    start = time.perf_counter()
    time.sleep(duration_seconds)
    elapsed = time.perf_counter() - start
    return {
        "workload": "blocking",
        "status": "completed",
        "warning": "Intentional event-loop blocking demonstration for profiler testing.",
        "requested_duration_seconds": duration_seconds,
        "actual_duration_seconds": round(elapsed, 4),
    }
