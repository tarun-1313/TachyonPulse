"""WebSocket endpoint for live profiling stack streaming (/ws/profiling/{session_id})."""

import asyncio
import hmac
import json
from typing import Optional

from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.db import session as db_session
from app.models.profiling import ProfilingSession, StackSample
from app.services.flamegraph_service import (
    build_folded_text_from_samples,
    folded_text_to_flame_tree,
)
from app.services.monitor_service import utc_now
from app.services.ws_manager import ws_manager

ws_router = APIRouter(tags=["Profiling WebSocket"])


def _is_valid_ws_token(token: Optional[str]) -> bool:
    """Validate optional/required WebSocket auth token."""
    settings = get_settings()
    if not token:
        # Allow local dashboard connections in development when no token is passed
        return settings.APP_ENV == "development"
    return hmac.compare_digest(token, settings.AGENT_API_KEY) or hmac.compare_digest(
        token, settings.SECRET_KEY
    )


@ws_router.websocket("/ws/profiling/{session_id}")
async def profiling_stream_ws(websocket: WebSocket, session_id: int) -> None:
    """
    Stream live profiling updates for a session over WebSocket.
    Validates auth & session existence, sends initial snapshot, and forwards
    bounded queue updates without blocking collection.
    """
    token = websocket.query_params.get("token") or websocket.headers.get("x-agent-token")
    if not _is_valid_ws_token(token):
        await websocket.close(code=4401, reason="Unauthorized WebSocket connection.")
        return

    if db_session.SessionLocal is None:
        await websocket.close(code=1011, reason="Database is not configured.")
        return

    db: Session = db_session.SessionLocal()
    try:
        prof_session = (
            db.query(ProfilingSession)
            .filter(ProfilingSession.id == session_id)
            .first()
        )
        if prof_session is None:
            await websocket.close(code=4404, reason="Profiling session not found.")
            return

        samples = (
            db.query(StackSample)
            .filter(StackSample.session_id == session_id)
            .all()
        )
        folded_text = build_folded_text_from_samples(samples)
        flame_tree = (
            folded_text_to_flame_tree(folded_text)
            if folded_text
            else {"name": "root", "value": 0, "children": []}
        )
        thread_count = len({s.thread_id for s in samples if s.thread_id})
        task_count = len({s.task_name for s in samples if s.task_name})
        session_status = prof_session.status
        total_samples = prof_session.total_samples
    finally:
        db.close()

    await websocket.accept()
    ws_manager.set_loop(asyncio.get_running_loop())
    sub = ws_manager.subscribe(session_id)

    # Send initial state so the UI immediately synchronizes
    await websocket.send_json(
        {
            "type": "session_snapshot",
            "session_id": session_id,
            "timestamp": utc_now().isoformat(),
            "sequence": ws_manager.next_sequence(session_id),
            "status": session_status,
            "total_samples": total_samples,
            "thread_count": thread_count,
            "task_count": task_count,
            "folded_text": folded_text,
            "flame_tree": flame_tree,
        }
    )

    async def _sender_loop() -> None:
        while True:
            msg = await sub.queue.get()
            await websocket.send_json(msg)

    async def _receiver_loop() -> None:
        while True:
            raw = await websocket.receive_text()
            try:
                data = json.loads(raw)
            except json.JSONDecodeError:
                await websocket.send_json(
                    {"type": "error", "detail": "Malformed JSON payload."}
                )
                continue
            if isinstance(data, dict) and data.get("type") == "ping":
                await websocket.send_json(
                    {"type": "pong", "timestamp": utc_now().isoformat()}
                )

    sender_task = asyncio.create_task(_sender_loop())
    receiver_task = asyncio.create_task(_receiver_loop())

    try:
        done, pending = await asyncio.wait(
            [sender_task, receiver_task],
            return_when=asyncio.FIRST_COMPLETED,
        )
        for task in pending:
            task.cancel()
            try:
                await task
            except (asyncio.CancelledError, WebSocketDisconnect):
                pass
        for task in done:
            exc = task.exception()
            if exc and not isinstance(exc, WebSocketDisconnect):
                raise exc
    except WebSocketDisconnect:
        pass
    finally:
        ws_manager.unsubscribe(sub)
