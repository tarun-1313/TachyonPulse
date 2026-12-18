"""
TachyonPulse Authenticated Local Monitoring & Python Profiling Agent.

Runs on the developer's machine to:
1. Check localhost and local-network targets registered in TachyonPulse.
2. Collect real Python process CPU, memory (RSS), thread count, and event-loop lag.
3. Push authenticated telemetry to the TachyonPulse backend.
"""

import argparse
import asyncio
from datetime import datetime, timezone
import logging
import os
from pathlib import Path
import platform
import socket
import time
from typing import Dict, List, Optional

import httpx
import psutil

try:
    from dotenv import load_dotenv

    _ROOT_ENV = Path(__file__).resolve().parents[1] / ".env"
    if _ROOT_ENV.exists():
        load_dotenv(_ROOT_ENV)
except ImportError:
    pass

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | agent | %(message)s",
)
logger = logging.getLogger("tachyonpulse.agent")


async def measure_event_loop_delay_ms(sample_sleep: float = 0.05) -> float:
    """Measure actual asyncio event-loop scheduling delay in milliseconds."""
    start = time.perf_counter()
    await asyncio.sleep(sample_sleep)
    elapsed = time.perf_counter() - start
    delay_ms = max(0.0, (elapsed - sample_sleep) * 1000.0)
    return round(delay_ms, 2)


def collect_process_metrics(proc: psutil.Process) -> Dict[str, object]:
    """Collect real CPU %, RSS memory MB, and thread count for a Python process."""
    cpu = proc.cpu_percent(interval=0.1)
    mem_bytes = proc.memory_info().rss
    return {
        "cpu_percent": round(float(cpu), 2),
        "memory_mb": round(mem_bytes / (1024 * 1024), 2),
        "thread_count": int(proc.num_threads()),
    }


async def check_local_target(
    client: httpx.AsyncClient,
    target: Dict[str, object],
) -> Dict[str, object]:
    """Check a single localhost or local-network target from the user's machine."""
    url = str(target["url"])
    site_id = int(target["id"])
    is_online = False
    status_code: Optional[int] = None
    response_time_ms: Optional[float] = None
    error_message: Optional[str] = None

    start = time.perf_counter()
    try:
        resp = await client.get(url, timeout=5.0)
        response_time_ms = round((time.perf_counter() - start) * 1000.0, 2)
        status_code = resp.status_code
        if 200 <= resp.status_code < 400:
            is_online = True
        else:
            error_message = f"HTTP {resp.status_code} response received."
    except httpx.TimeoutException:
        error_message = "Local target timed out after 5s."
    except httpx.ConnectError as exc:
        error_message = f"Connection failed: {exc}"
    except httpx.RequestError as exc:
        error_message = f"Local request error: {exc}"

    return {
        "website_id": site_id,
        "is_online": is_online,
        "status_code": status_code,
        "response_time_ms": response_time_ms,
        "error_message": error_message,
        "checked_at": datetime.now(timezone.utc).isoformat(),
    }


async def run_agent_cycle(
    backend_url: str,
    token: str,
    agent_name: str,
    proc: psutil.Process,
) -> None:
    """Execute one registration, metrics collection, and local target check cycle."""
    headers = {"X-Agent-Token": token}
    base = backend_url.rstrip("/")

    async with httpx.AsyncClient(timeout=10.0) as client:
        # 1. Register / heartbeat
        reg_payload = {
            "name": agent_name,
            "hostname": socket.gethostname(),
            "python_version": platform.python_version(),
            "pid": proc.pid,
        }
        reg_resp = await client.post(
            f"{base}/api/v1/agents/register",
            json=reg_payload,
            headers=headers,
        )
        reg_resp.raise_for_status()

        # 2. Collect real process metrics + event-loop delay
        proc_stats = collect_process_metrics(proc)
        loop_delay = await measure_event_loop_delay_ms()
        metric_payload = {
            "agent_name": agent_name,
            **proc_stats,
            "event_loop_delay_ms": loop_delay,
        }
        metric_resp = await client.post(
            f"{base}/api/v1/agents/metrics",
            json=metric_payload,
            headers=headers,
        )
        metric_resp.raise_for_status()
        logger.info(
            "Sent metrics for %s (pid=%s): cpu=%.2f%% mem=%.2fMB loop_delay=%.2fms",
            agent_name,
            proc.pid,
            proc_stats["cpu_percent"],
            proc_stats["memory_mb"],
            loop_delay,
        )

        # 3. Fetch local targets and execute local HTTP checks
        targets_resp = await client.get(
            f"{base}/api/v1/agents/targets",
            headers=headers,
        )
        targets_resp.raise_for_status()
        targets: List[Dict[str, object]] = targets_resp.json()

        if targets:
            results = await asyncio.gather(
                *(check_local_target(client, target) for target in targets)
            )
            batch_resp = await client.post(
                f"{base}/api/v1/agents/local-checks",
                json={"agent_name": agent_name, "results": list(results)},
                headers=headers,
            )
            batch_resp.raise_for_status()
            logger.info("Submitted %d local target check(s).", len(results))

        # 4. Check for UI-started profiling sessions on this external agent
        try:
            active_resp = await client.get(
                f"{base}/api/v1/profiling/sessions/active",
                params={"agent_name": agent_name},
                headers=headers,
            )
            if active_resp.status_code == 200 and active_resp.json():
                active_sess = active_resp.json()
                sess_id = active_sess["id"]
                target_pid = active_sess.get("process_id") or proc.pid
                from profiler.thread_sampler import try_pyspy_dump

                dump_res = try_pyspy_dump(int(target_pid))
                if not dump_res["supported"]:
                    diag = (
                        f"External py-spy attachment failed for PID {target_pid}: "
                        f"{dump_res['error']}. Launch the target service with "
                        "PYTHONPATH=agent and TACHYONPULSE_PROFILE=1 for full "
                        "in-process OS thread + async-aware profiling."
                    )
                    await client.post(
                        f"{base}/api/v1/profiling/sessions/{sess_id}/diagnostic",
                        json={"diagnostic_message": diag, "mark_failed": True},
                        headers=headers,
                    )
                    logger.warning(diag)
        except Exception as exc:
            logger.debug("Active session poll skipped: %s", exc)


def resolve_target_process(target_pid: Optional[int]) -> psutil.Process:
    """Resolve target process, unwrapping Windows venv launcher stubs if present."""
    if target_pid is None:
        return psutil.Process()
    proc = psutil.Process(target_pid)
    try:
        children = proc.children()
        if (
            proc.name().lower() == "python.exe"
            and len(children) == 1
            and children[0].name().lower() == "python.exe"
            and proc.memory_info().rss < 10 * 1024 * 1024
        ):
            return children[0]
    except psutil.Error:
        pass
    return proc


async def main() -> None:
    parser = argparse.ArgumentParser(description="TachyonPulse Local Monitoring Agent")
    parser.add_argument(
        "--backend",
        default=os.getenv("TACHYONPULSE_BACKEND_URL", "http://127.0.0.1:8000"),
        help="TachyonPulse backend base URL",
    )
    parser.add_argument(
        "--token",
        default=os.getenv("AGENT_API_KEY", "tachyon-dev-agent-key"),
        help="Agent authentication token (X-Agent-Token)",
    )
    parser.add_argument(
        "--name",
        default=f"local-agent-{socket.gethostname()}",
        help="Unique agent name",
    )
    parser.add_argument(
        "--target-pid",
        type=int,
        default=None,
        help="Optional PID of a local Python process (e.g. simulator) to profile",
    )
    parser.add_argument(
        "--interval",
        type=int,
        default=5,
        help="Reporting interval in seconds",
    )
    parser.add_argument(
        "--once",
        action="store_true",
        help="Run a single reporting cycle and exit",
    )
    args = parser.parse_args()

    proc = resolve_target_process(args.target_pid)
    # Prime cpu_percent() so the first sample is meaningful
    proc.cpu_percent(interval=None)

    while True:
        try:
            await run_agent_cycle(args.backend, args.token, args.name, proc)
        except Exception as exc:
            logger.error("Agent cycle failed (%s): %s", type(exc).__name__, exc)

        if args.once:
            break
        await asyncio.sleep(args.interval)


if __name__ == "__main__":
    asyncio.run(main())
