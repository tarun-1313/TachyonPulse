"""
Lightweight async-aware distributed tracing helper for TachyonPulse Python agents.

Uses Python standard library `contextvars` so trace_id and parent_span_id
propagate cleanly across `asyncio` tasks and `await` boundaries without
external dependencies. Automatically sanitizes sensitive headers and tokens.
"""

from __future__ import annotations

from collections import deque
from contextlib import contextmanager
from contextvars import ContextVar
from datetime import datetime, timezone
import functools
import inspect
import threading
import time
from typing import Any, Callable, Deque, Dict, List, Optional
import uuid

_SENSITIVE_KEYS = {
    "authorization",
    "proxy-authorization",
    "cookie",
    "set-cookie",
    "x-api-key",
    "x-agent-token",
    "password",
    "secret",
    "token",
}

_TRACE_CTX: ContextVar[Optional[Dict[str, Any]]] = ContextVar(
    "tachyonpulse_trace_ctx", default=None
)
_SPAN_STACK: ContextVar[tuple] = ContextVar("tachyonpulse_span_stack", default=())

_TRACE_BUFFER: Deque[Dict[str, Any]] = deque(maxlen=200)
_BUFFER_LOCK = threading.Lock()


def _utc_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def sanitize_headers(headers: Dict[str, Any]) -> Dict[str, Any]:
    """Strip sensitive authentication headers, cookies, and tokens."""
    clean: Dict[str, Any] = {}
    for k, v in headers.items():
        lk = str(k).lower()
        if any(s in lk for s in _SENSITIVE_KEYS):
            clean[str(k)] = "[REDACTED]"
        else:
            clean[str(k)] = v
    return clean


def pop_completed_traces() -> List[Dict[str, Any]]:
    """Drain completed traces ready to be shipped to `/api/v1/apm/traces`."""
    with _BUFFER_LOCK:
        items = list(_TRACE_BUFFER)
        _TRACE_BUFFER.clear()
        return items


def current_trace_id() -> Optional[str]:
    ctx = _TRACE_CTX.get()
    return ctx["trace_id"] if ctx else None


def current_span_id() -> Optional[str]:
    stack = _SPAN_STACK.get()
    return stack[-1] if stack else None


def get_propagation_headers() -> Dict[str, str]:
    """Return trace context headers for outgoing HTTP requests."""
    tid = current_trace_id()
    sid = current_span_id()
    headers: Dict[str, str] = {}
    if tid:
        headers["x-tachyon-trace-id"] = tid
    if sid:
        headers["x-tachyon-parent-span-id"] = sid
    return headers


@contextmanager
def trace_span(
    operation_name: str,
    service_name: str = "python-service",
    span_kind: str = "internal",
    attributes: Optional[Dict[str, Any]] = None,
    filename: Optional[str] = None,
    line_number: Optional[int] = None,
):
    """Record a child span inside the active async/sync trace context."""
    ctx = _TRACE_CTX.get()
    if ctx is None:
        yield None
        return

    span_id = uuid.uuid4().hex[:16]
    stack = _SPAN_STACK.get()
    parent_span_id = stack[-1] if stack else ctx["root_span_id"]

    start_mono = time.perf_counter()
    start_offset_ms = (start_mono - ctx["start_mono"]) * 1000.0
    started_at = _utc_iso()
    status = "ok"
    error_message: Optional[str] = None

    token = _SPAN_STACK.set(stack + (span_id,))
    try:
        yield span_id
    except Exception as exc:
        status = "error"
        error_message = f"{type(exc).__name__}: {exc}"
        raise
    finally:
        _SPAN_STACK.reset(token)
        duration_ms = max(0.01, (time.perf_counter() - start_mono) * 1000.0)
        ended_at = _utc_iso()
        span_record = {
            "span_id": span_id,
            "parent_span_id": parent_span_id,
            "service_name": service_name,
            "operation_name": operation_name,
            "span_kind": span_kind,
            "status": status,
            "error_message": error_message,
            "filename": filename,
            "line_number": line_number or 0,
            "start_offset_ms": round(start_offset_ms, 3),
            "duration_ms": round(duration_ms, 3),
            "started_at": started_at,
            "ended_at": ended_at,
            "attributes": sanitize_headers(attributes or {}),
        }
        ctx["spans"].append(span_record)


def traced(
    operation_name: Optional[str] = None,
    service_name: str = "python-service",
    span_kind: str = "internal",
) -> Callable[[Callable[..., Any]], Callable[..., Any]]:
    """Decorator to instrument sync or async functions as child spans."""

    def decorator(fn: Callable[..., Any]) -> Callable[..., Any]:
        op = operation_name or fn.__qualname__
        code = getattr(fn, "__code__", None)
        fname = code.co_filename if code else None
        lineno = code.co_firstlineno if code else None

        if inspect.iscoroutinefunction(fn):
            @functools.wraps(fn)
            async def async_wrapper(*args: Any, **kwargs: Any) -> Any:
                with trace_span(
                    op,
                    service_name=service_name,
                    span_kind=span_kind,
                    filename=fname,
                    line_number=lineno,
                ):
                    return await fn(*args, **kwargs)

            return async_wrapper

        @functools.wraps(fn)
        def sync_wrapper(*args: Any, **kwargs: Any) -> Any:
            with trace_span(
                op,
                service_name=service_name,
                span_kind=span_kind,
                filename=fname,
                line_number=lineno,
            ):
                return fn(*args, **kwargs)

        return sync_wrapper

    return decorator


class TachyonASGIMiddleware:
    """Pure ASGI middleware that captures root HTTP request traces without blocking."""

    def __init__(self, app: Any, service_name: str = "fastapi-app") -> None:
        self.app = app
        self.service_name = service_name

    async def __call__(self, scope: Dict[str, Any], receive: Any, send: Any) -> None:
        if scope.get("type") != "http":
            await self.app(scope, receive, send)
            return

        method = scope.get("method", "GET")
        path = scope.get("path", "/")
        raw_headers = {
            k.decode("latin-1"): v.decode("latin-1")
            for k, v in scope.get("headers", [])
        }
        trace_id = raw_headers.get("x-tachyon-trace-id") or uuid.uuid4().hex
        incoming_parent_span_id = raw_headers.get("x-tachyon-parent-span-id")
        root_span_id = uuid.uuid4().hex[:16]
        start_mono = time.perf_counter()
        started_at = _utc_iso()
        status_code = 500
        error_message: Optional[str] = None

        ctx: Dict[str, Any] = {
            "trace_id": trace_id,
            "root_span_id": root_span_id,
            "start_mono": start_mono,
            "spans": [],
        }
        ctx_token = _TRACE_CTX.set(ctx)
        stack_token = _SPAN_STACK.set((root_span_id,))

        async def send_wrapper(message: Dict[str, Any]) -> None:
            nonlocal status_code
            if message.get("type") == "http.response.start":
                status_code = int(message.get("status", 200))
            await send(message)

        try:
            await self.app(scope, receive, send_wrapper)
        except Exception as exc:
            error_message = f"{type(exc).__name__}: {exc}"
            raise
        finally:
            _SPAN_STACK.reset(stack_token)
            _TRACE_CTX.reset(ctx_token)
            duration_ms = max(0.01, (time.perf_counter() - start_mono) * 1000.0)
            ended_at = _utc_iso()
            status = "error" if status_code >= 500 or error_message else "ok"
            if status == "error" and not error_message:
                error_message = f"HTTP {status_code}"

            root_span = {
                "span_id": root_span_id,
                "parent_span_id": incoming_parent_span_id,
                "service_name": self.service_name,
                "operation_name": f"{method} {path}",
                "span_kind": "server",
                "status": status,
                "error_message": error_message,
                "start_offset_ms": 0.0,
                "duration_ms": round(duration_ms, 3),
                "started_at": started_at,
                "ended_at": ended_at,
                "attributes": sanitize_headers(
                    {
                        "http.method": method,
                        "http.path": path,
                        "http.status_code": status_code,
                        **{
                            k: v
                            for k, v in raw_headers.items()
                            if k.lower() in {"host", "user-agent", "content-type"}
                        },
                    }
                ),
            }

            trace_payload = {
                "trace_id": trace_id,
                "service_name": self.service_name,
                "root_operation": f"{method} {path}",
                "http_method": method,
                "http_route": path,
                "status_code": status_code,
                "has_error": status == "error",
                "error_message": error_message,
                "duration_ms": round(duration_ms, 3),
                "started_at": started_at,
                "ended_at": ended_at,
                "spans": [root_span, *ctx["spans"]],
            }
            with _BUFFER_LOCK:
                _TRACE_BUFFER.append(trace_payload)
