"""TachyonPulse Workload Simulator — independent FastAPI app (default port 8001)."""

from fastapi import FastAPI, HTTPException, Query, status

from workloads.tasks import (
    release_retained_memory,
    run_async_workload,
    run_blocking_workload,
    run_cpu_workload,
    run_memory_workload,
    run_normal_workload,
)

app = FastAPI(
    title="TachyonPulse Workload Simulator",
    version="1.0.0",
    description=(
        "Independent testing tool that generates controlled CPU, memory, asyncio, "
        "and blocking workloads for future TachyonPulse profiler verification."
    ),
)


@app.get("/", tags=["Root"], summary="Simulator overview")
def read_root() -> dict:
    """Return simulator status and available workload endpoints."""
    return {
        "message": "TachyonPulse Workload Simulator is running.",
        "endpoints": [
            "/health",
            "/workload/normal",
            "/workload/cpu",
            "/workload/memory",
            "/workload/memory/release",
            "/workload/async",
            "/workload/blocking",
        ],
    }


@app.get("/health", tags=["Health"], summary="Simulator health check")
def health_check() -> dict:
    """Return simulator health status."""
    return {
        "status": "healthy",
        "application": "TachyonPulse Workload Simulator",
    }


@app.get("/workload/normal", tags=["Workloads"], summary="Normal lightweight workload")
def workload_normal() -> dict:
    """Run a fast, lightweight computation."""
    return run_normal_workload()


@app.get("/workload/cpu", tags=["Workloads"], summary="Controlled CPU workload")
def workload_cpu(
    duration: float = Query(
        default=0.5,
        ge=0.05,
        le=3.0,
        description="CPU computation duration in seconds (0.05 to 3.0).",
    ),
) -> dict:
    """Run controlled CPU-intensive computation within strict safe limits."""
    return run_cpu_workload(duration)


@app.get("/workload/memory", tags=["Workloads"], summary="Controlled memory workload")
def workload_memory(
    size_mb: int = Query(
        default=16,
        ge=1,
        le=128,
        description="Memory to allocate in megabytes (1 to 128 MB).",
    ),
    persist: bool = Query(
        default=False,
        description="If true, retain allocation in a capped pool until /workload/memory/release is called.",
    ),
) -> dict:
    """Allocate a bounded amount of memory and optionally release it immediately."""
    try:
        return run_memory_workload(size_mb=size_mb, persist=persist)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc


@app.post(
    "/workload/memory/release",
    tags=["Workloads"],
    summary="Release retained simulator memory",
)
def workload_memory_release() -> dict:
    """Release any memory retained by /workload/memory?persist=true."""
    return release_retained_memory()


@app.get("/workload/async", tags=["Workloads"], summary="Concurrent asyncio workload")
async def workload_async(
    tasks: int = Query(
        default=5,
        ge=1,
        le=20,
        description="Number of concurrent asyncio tasks (1 to 20).",
    ),
    delay_seconds: float = Query(
        default=0.1,
        ge=0.01,
        le=1.0,
        description="Sleep duration per async task in seconds (0.01 to 1.0).",
    ),
) -> dict:
    """Run multiple asyncio tasks concurrently."""
    return await run_async_workload(tasks=tasks, delay_seconds=delay_seconds)


@app.get(
    "/workload/blocking",
    tags=["Workloads"],
    summary="Intentional event-loop blocking demonstration",
)
async def workload_blocking(
    duration: float = Query(
        default=0.5,
        ge=0.05,
        le=2.0,
        description="Blocking sleep duration in seconds (0.05 to 2.0).",
    ),
) -> dict:
    """
    INTENTIONAL EVENT-LOOP BLOCKING DEMONSTRATION.

    Calls synchronous time.sleep() inside an async endpoint to demonstrate
    how blocking calls stall the asyncio event loop for profiler testing.
    """
    return run_blocking_workload(duration)
