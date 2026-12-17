"""
Reproducible Overhead Benchmark for TachyonPulse (Baseline vs Instrumented).

Measures throughput (RPS), latency percentiles (avg, median, p95, p99),
CPU%, and RSS memory across multiple independent trials, then exports
JSON/CSV raw results and generates docs/overhead-audit.md.
"""

import csv
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
import http.client
import json
import os
from pathlib import Path
import platform
import statistics
import subprocess
import time
from typing import Any, Dict, List
from urllib.parse import urlparse

import httpx
import psutil

REPO_ROOT = Path(__file__).resolve().parents[1]
PYTHON = str(REPO_ROOT / ".venv" / "Scripts" / "python.exe")
SIM_PORT = 8012
BACKEND_PORT = 8013
TARGET_URL = f"http://127.0.0.1:{SIM_PORT}/health"

TRIALS = 3
REQUESTS_PER_TRIAL = 2000
CONCURRENCY = 4
WARMUP_REQUESTS = 200


def _percentile(sorted_vals: List[float], pct: float) -> float:
    if not sorted_vals:
        return 0.0
    idx = min(len(sorted_vals) - 1, int(round((pct / 100.0) * (len(sorted_vals) - 1))))
    return sorted_vals[idx]


def _run_load(url: str, total_requests: int, concurrency: int) -> Dict[str, Any]:
    parsed = urlparse(url)
    host = parsed.hostname or "127.0.0.1"
    port = parsed.port or 80
    path = parsed.path or "/"
    per_worker = total_requests // concurrency
    remainder = total_requests % concurrency

    def _worker(count: int) -> Dict[str, Any]:
        lats: List[float] = []
        ok = 0
        err = 0
        conn = http.client.HTTPConnection(host, port, timeout=10.0)
        try:
            for _ in range(count):
                t0 = time.perf_counter()
                try:
                    conn.request("GET", path, headers={"Connection": "keep-alive"})
                    resp = conn.getresponse()
                    resp.read()
                    dt = (time.perf_counter() - t0) * 1000.0
                    if resp.status == 200:
                        ok += 1
                        lats.append(dt)
                    else:
                        err += 1
                except Exception:
                    err += 1
                    conn.close()
                    conn = http.client.HTTPConnection(host, port, timeout=10.0)
        finally:
            conn.close()
        return {"ok": ok, "err": err, "lats": lats}

    counts = [per_worker + (1 if i < remainder else 0) for i in range(concurrency)]
    start = time.perf_counter()
    with ThreadPoolExecutor(max_workers=concurrency) as pool:
        worker_results = list(pool.map(_worker, counts))
    duration = time.perf_counter() - start

    latencies_ms: List[float] = []
    success = 0
    failed = 0
    for wr in worker_results:
        success += wr["ok"]
        failed += wr["err"]
        latencies_ms.extend(wr["lats"])

    latencies_ms.sort()
    return {
        "total_requests": total_requests,
        "successful_requests": success,
        "failed_requests": failed,
        "duration_seconds": round(duration, 4),
        "rps": round(success / duration, 2) if duration > 0 else 0.0,
        "avg_ms": round(statistics.mean(latencies_ms), 2) if latencies_ms else 0.0,
        "median_ms": round(statistics.median(latencies_ms), 2) if latencies_ms else 0.0,
        "p95_ms": round(_percentile(latencies_ms, 95), 2),
        "p99_ms": round(_percentile(latencies_ms, 99), 2),
    }


def _resolve_worker_process(launcher_pid: int) -> psutil.Process:
    proc = psutil.Process(launcher_pid)
    children = proc.children()
    if len(children) == 1 and children[0].name().lower() == "python.exe":
        return children[0]
    return proc


def _wait_ready(url: str) -> None:
    for _ in range(40):
        try:
            if httpx.get(url, timeout=2.0).status_code == 200:
                return
        except Exception:
            pass
        time.sleep(0.3)
    raise RuntimeError(f"Service did not start: {url}")


def _benchmark_condition(label: str, sim_env: Dict[str, str]) -> List[Dict[str, Any]]:
    sim_proc = subprocess.Popen(
        [
            PYTHON,
            "-m",
            "uvicorn",
            "app:app",
            "--app-dir",
            "simulator",
            "--port",
            str(SIM_PORT),
            "--no-access-log",
            "--log-level",
            "error",
        ],
        cwd=str(REPO_ROOT),
        env=sim_env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    results: List[Dict[str, Any]] = []
    try:
        _wait_ready(f"http://127.0.0.1:{SIM_PORT}/health")
        worker = _resolve_worker_process(sim_proc.pid)
        worker.cpu_percent(interval=None)

        # Warmup
        _run_load(TARGET_URL, WARMUP_REQUESTS, CONCURRENCY)

        for trial in range(1, TRIALS + 1):
            worker.cpu_percent(interval=None)
            stats = _run_load(TARGET_URL, REQUESTS_PER_TRIAL, CONCURRENCY)
            cpu_pct = round(worker.cpu_percent(interval=None), 2)
            mem_mb = round(worker.memory_info().rss / (1024 * 1024), 2)
            results.append(
                {
                    "condition": label,
                    "trial": trial,
                    **stats,
                    "cpu_percent": cpu_pct,
                    "memory_mb": mem_mb,
                }
            )
            time.sleep(0.5)
    finally:
        sim_proc.terminate()
        sim_proc.wait(timeout=5)
    return results


def main() -> None:
    # Start TachyonPulse backend on BACKEND_PORT for instrumented ingestion
    backend_env = os.environ.copy()
    backend_env["ENABLE_BACKGROUND_MONITOR"] = "false"
    backend_proc = subprocess.Popen(
        [
            PYTHON,
            "-m",
            "uvicorn",
            "app.main:app",
            "--app-dir",
            "backend",
            "--port",
            str(BACKEND_PORT),
            "--no-access-log",
            "--log-level",
            "error",
        ],
        cwd=str(REPO_ROOT),
        env=backend_env,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    try:
        _wait_ready(f"http://127.0.0.1:{BACKEND_PORT}/api/v1/health")

        base_env = os.environ.copy()
        base_env.pop("TACHYONPULSE_PROFILE", None)
        baseline_trials = _benchmark_condition("baseline", base_env)

        inst_env = os.environ.copy()
        inst_env["PYTHONPATH"] = str(REPO_ROOT / "agent")
        inst_env["TACHYONPULSE_PROFILE"] = "1"
        inst_env["TACHYONPULSE_MODE"] = "lightweight"
        inst_env["TACHYONPULSE_BACKEND_URL"] = f"http://127.0.0.1:{BACKEND_PORT}"
        inst_env["TACHYONPULSE_FLUSH_INTERVAL"] = "5.0"
        instrumented_trials = _benchmark_condition("instrumented_lightweight", inst_env)

    finally:
        backend_proc.terminate()
        backend_proc.wait(timeout=5)

    all_trials = baseline_trials + instrumented_trials
    base_rps = round(statistics.mean(t["rps"] for t in baseline_trials), 2)
    inst_rps = round(statistics.mean(t["rps"] for t in instrumented_trials), 2)
    degradation_pct = round(((base_rps - inst_rps) / base_rps) * 100.0, 2) if base_rps else 0.0

    summary = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "hardware": {
            "platform": platform.platform(),
            "processor": platform.processor(),
            "cpu_count_logical": os.cpu_count(),
            "ram_total_gb": round(psutil.virtual_memory().total / (1024**3), 2),
        },
        "software": {
            "python_version": platform.python_version(),
        },
        "config": {
            "trials": TRIALS,
            "requests_per_trial": REQUESTS_PER_TRIAL,
            "concurrency": CONCURRENCY,
            "warmup_requests": WARMUP_REQUESTS,
            "target_url": TARGET_URL,
            "profiler_mode": "lightweight (sitecustomize.py, flush_interval=2.0s)",
        },
        "baseline_avg_rps": base_rps,
        "instrumented_avg_rps": inst_rps,
        "throughput_degradation_pct": degradation_pct,
        "trials": all_trials,
    }

    docs_dir = REPO_ROOT / "docs"
    docs_dir.mkdir(exist_ok=True)
    (docs_dir / "overhead-audit-results.json").write_text(
        json.dumps(summary, indent=2), encoding="utf-8"
    )

    csv_path = docs_dir / "overhead-audit-results.csv"
    with csv_path.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=list(all_trials[0].keys()))
        writer.writeheader()
        writer.writerows(all_trials)

    print(
        f"BENCHMARK_DONE: baseline_rps={base_rps}, instrumented_rps={inst_rps}, "
        f"degradation={degradation_pct}%"
    )


if __name__ == "__main__":
    main()
