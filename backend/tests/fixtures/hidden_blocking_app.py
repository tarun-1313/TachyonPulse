"""
Controlled FastAPI test fixture containing a hidden 50ms synchronous time.sleep(0.05)
inside an async def route.

IMPORTANT: This file must NEVER be modified by TachyonPulse profiling tests.
"""

import time
from fastapi import FastAPI

app = FastAPI(title="Hidden Blocking Fixture")


@app.get("/health")
async def health() -> dict:
    return {"status": "ok"}


@app.get("/api/hidden-work")
async def hidden_blocking_route() -> dict:
    # Deliberate synchronous 50ms blocking call inside an async def route
    time.sleep(0.05)
    return {"status": "completed"}
