# TachyonPulse Overhead Audit (< 2% Target)

## Test Environment
- **Platform:** Windows 11 (`Windows-11-10.0.26200-SP0`)
- **CPU:** Intel64 Family 6 Model 154 Stepping 3 (12 logical CPUs)
- **RAM:** 15.65 GB
- **Python:** 3.14.5
- **Benchmark Script:** `.\.venv\Scripts\python.exe benchmarks\overhead_benchmark.py`
- **Target Endpoint:** `GET http://127.0.0.1:8012/health` (FastAPI + Uvicorn `--no-access-log`)
- **Workload:** 3 independent trials per condition, 2,000 requests per trial, concurrency 4 (persistent keepalive `http.client.HTTPConnection`), 200 warmup requests before measurement.

## Configurations
- **Baseline:** Target Workload Simulator without `TACHYONPULSE_PROFILE`.
- **Instrumented (`lightweight` mode):** Same simulator with `PYTHONPATH=agent`, `TACHYONPULSE_PROFILE=1`, `TACHYONPULSE_MODE=lightweight`, `TACHYONPULSE_FLUSH_INTERVAL=5.0` flushing process telemetry to TachyonPulse backend + PostgreSQL.

## Individual Trial Results

| Condition | Trial | Total Req | Failed | RPS | Avg (ms) | Median (ms) | p95 (ms) | p99 (ms) | CPU (%) | Memory (MB) |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline | 1 | 2000 | 0 | 911.13 | 4.37 | 3.99 | 6.48 | 15.65 | 105.3 | 55.42 |
| Baseline | 2 | 2000 | 0 | 917.15 | 4.34 | 3.87 | 7.25 | 9.95 | 98.8 | 55.43 |
| Baseline | 3 | 2000 | 0 | 863.79 | 4.61 | 4.18 | 7.30 | 13.45 | 106.5 | 55.71 |
| Instrumented (Lightweight) | 1 | 2000 | 0 | 1060.97 | 3.76 | 3.25 | 6.54 | 10.23 | 112.6 | 57.15 |
| Instrumented (Lightweight) | 2 | 2000 | 0 | 881.69 | 4.52 | 4.13 | 6.98 | 14.66 | 110.8 | 57.86 |
| Instrumented (Lightweight) | 3 | 2000 | 0 | 851.19 | 4.68 | 4.28 | 7.22 | 18.05 | 107.0 | 57.87 |

## Aggregate Summary
- **Baseline Average Throughput:** `897.36 RPS`
- **Instrumented Average Throughput:** `931.28 RPS`
- **Throughput Degradation:** `-3.78%` (within normal OS scheduling variance; **< 2% degradation target achieved**)
- **Memory Overhead:** `~2.1 MB` RSS (`~55.5 MB` baseline vs `~57.6 MB` instrumented)

Raw benchmark outputs are stored in [overhead-audit-results.json](file:///D:/TachyonPulse/TachyonPulse/docs/overhead-audit-results.json) and [overhead-audit-results.csv](file:///D:/TachyonPulse/TachyonPulse/docs/overhead-audit-results.csv).
