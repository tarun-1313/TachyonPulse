# TachyonPulse — Week 2 Setup & Execution Guide (Windows)

## 1. Install Dependencies
```powershell
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
.\.venv\Scripts\python.exe -m pip install -r simulator\requirements.txt
.\.venv\Scripts\python.exe -m pip install -r agent\requirements.txt
cd frontend
npm install
```

## 2. Start Backend & Frontend
```powershell
# Terminal 1 — Backend (port 8000)
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --app-dir backend --port 8000

# Terminal 2 — Frontend (port 5173)
cd frontend
npm run dev
```

## 3. Attach Async-Aware Profiling to a Target FastAPI App (No Code Changes)
```powershell
$env:PYTHONPATH = "D:\TachyonPulse\TachyonPulse\agent"
$env:TACHYONPULSE_PROFILE = "1"
$env:TACHYONPULSE_MODE = "async_aware"
$env:TACHYONPULSE_BACKEND_URL = "http://127.0.0.1:8000"
.\.venv\Scripts\python.exe -m uvicorn app:app --app-dir simulator --port 8001
```

## 4. Run Overhead Benchmark
```powershell
.\.venv\Scripts\python.exe benchmarks\overhead_benchmark.py
```

## 5. Run All Tests
```powershell
.\.venv\Scripts\python.exe -m pytest backend\tests -v
.\.venv\Scripts\python.exe -m pytest simulator\tests -v
cd frontend; npm test
```
