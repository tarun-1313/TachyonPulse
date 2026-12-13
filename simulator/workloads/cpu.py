"""Controlled CPU-intensive workload for profiler testing."""

import math
import time
from typing import Dict


def run_cpu_workload(duration_seconds: float) -> Dict[str, object]:
    """Perform bounded CPU-intensive math until duration_seconds elapses."""
    start = time.perf_counter()
    iterations = 0
    acc = 0.0
    while (time.perf_counter() - start) < duration_seconds:
        for i in range(1, 500):
            acc += math.sqrt(i) * math.sin(i)
        iterations += 500

    elapsed = time.perf_counter() - start
    return {
        "workload": "cpu",
        "status": "completed",
        "requested_duration_seconds": duration_seconds,
        "actual_duration_seconds": round(elapsed, 4),
        "iterations": iterations,
        "checksum": round(acc, 4),
    }
