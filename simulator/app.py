"""TachyonPulse Target Workload Simulator — independent FastAPI app (port 8001)."""

from contextlib import asynccontextmanager, nullcontext
from datetime import datetime, timezone
import logging
import os
from typing import AsyncIterator

from fastapi import FastAPI, HTTPException, Query, status

try:
    if os.getenv("TACHYONPULSE_PROFILE") == "1":
        from apm_tracer import TachyonASGIMiddleware, trace_span  # type: ignore
    else:
        TachyonASGIMiddleware = None  # type: ignore
        trace_span = None  # type: ignore
except ImportError:
    TachyonASGIMiddleware = None  # type: ignore
    trace_span = None  # type: ignore


def _span(op: str, service: str = "tachyonpulse-simulator", kind: str = "internal"):
    if trace_span is not None:
        return trace_span(op, service_name=service, span_kind=kind)
    return nullcontext()

from workloads.async_tasks import (
    run_async_workload,
    run_blocking_workload,
    run_normal_workload,
)
from workloads.cpu import run_cpu_workload
from workloads.memory import clear_retained_memory, run_memory_workload

SIMULATOR_VERSION = "1.0.0"

logger = logging.getLogger("tachyonpulse.simulator")
if not logger.handlers:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
    )


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    """Log simulator startup and clean shutdown."""
    logger.info(
        "Simulator starting (pid=%s, profile=%s, mode=%s)",
        os.getpid(),
        os.getenv("TACHYONPULSE_PROFILE", "0"),
        os.getenv("TACHYONPULSE_MODE", "off"),
    )
    try:
        yield
    finally:
        logger.info("Simulator shutting down (pid=%s)", os.getpid())


app = FastAPI(
    title="TachyonPulse Workload Simulator",
    version=SIMULATOR_VERSION,
    description=(
        "Local testing target that generates controlled CPU spikes, memory "
        "retention, concurrent asyncio tasks, and event-loop blocking."
    ),
    lifespan=lifespan,
)

if TachyonASGIMiddleware is not None:
    app.add_middleware(TachyonASGIMiddleware, service_name="tachyonpulse-simulator")


@app.get("/", tags=["Root"], summary="Simulator overview")
def read_root() -> dict:
    """Return simulator status and available workload endpoints."""
    return {
        "message": "TachyonPulse Workload Simulator is running.",
        "version": SIMULATOR_VERSION,
        "endpoints": [
            "/health",
            "/workload/normal",
            "/workload/cpu",
            "/workload/memory",
            "/workload/memory/clear",
            "/workload/async",
            "/workload/blocking",
        ],
    }


@app.get("/health", tags=["Health"], summary="Simulator health check")
def health_check() -> dict:
    """Return simulator health status, version, and current UTC timestamp."""
    return {
        "status": "healthy",
        "application": "TachyonPulse Workload Simulator",
        "version": SIMULATOR_VERSION,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.get("/workload/normal", tags=["Workloads"], summary="Normal async baseline workload")
async def workload_normal() -> dict:
    """Run a lightweight asynchronous baseline operation."""
    return await run_normal_workload()


@app.get("/workload/cpu", tags=["Workloads"], summary="Controlled CPU spike workload")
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


@app.get("/workload/memory", tags=["Workloads"], summary="Controlled memory retention workload")
def workload_memory(
    size_mb: int = Query(
        default=16,
        ge=1,
        le=128,
        description="Memory to allocate in megabytes (1 to 128 MB).",
    ),
    persist: bool = Query(
        default=True,
        description="If true, retain allocation until /workload/memory/clear is called.",
    ),
) -> dict:
    """Allocate a bounded amount of memory and optionally retain it for testing."""
    try:
        return run_memory_workload(size_mb=size_mb, persist=persist)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc


@app.post(
    "/workload/memory/clear",
    tags=["Workloads"],
    summary="Clear retained simulator memory",
)
@app.post(
    "/workload/memory/release",
    tags=["Workloads"],
    include_in_schema=False,
)
def workload_memory_clear() -> dict:
    """Release any memory retained by /workload/memory."""
    return clear_retained_memory()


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
    with _span("run_async_workload", kind="internal"):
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
    with _span("run_blocking_workload", kind="internal"):
        return run_blocking_workload(duration)


@app.get("/workload/error", tags=["Workloads"], summary="Intentional error trace demonstration")
async def workload_error() -> dict:
    """Raise a controlled 500 error for distributed tracing error inspection."""
    with _span("simulate_downstream_failure", service="simulator-worker", kind="internal"):
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Simulated downstream failure for tracing verification",
        )
