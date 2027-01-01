"""Real HTTP website monitoring service with IP pinning, redirect SSRF checks, and alert lifecycle."""

import asyncio
from datetime import datetime, timedelta, timezone
import logging
import time
from typing import Iterable, Optional
from urllib.parse import urljoin, urlparse

import httpcore
import httpx
from sqlalchemy.orm import Session

from app.core.config import get_settings
import app.db.session as db_session
from app.models.agent import Agent
from app.models.alert import Alert
from app.models.monitoring_result import MonitoringResult
from app.models.website import Website
from app.utils.ssrf import (
    DNSResolutionError,
    SSRFBlockedError,
    resolve_and_validate_public_ips,
    validate_target_url,
)

logger = logging.getLogger(__name__)

HIGH_RESPONSE_TIME_MS = 2000.0
MAX_REDIRECTS = 5
REDIRECT_STATUS_CODES = {301, 302, 303, 307, 308}


class _PinnedIPNetworkBackend(httpcore.AsyncNetworkBackend):
    """
    Network backend wrapper that connects TCP to a pre-validated IP address
    to prevent DNS rebinding while preserving TLS SNI and cert verification.
    """

    def __init__(
        self,
        inner: httpcore.AsyncNetworkBackend,
        expected_host: str,
        pinned_ip: str,
    ) -> None:
        self._inner = inner
        self._expected_host = expected_host
        self._pinned_ip = pinned_ip

    async def connect_tcp(
        self,
        host: str,
        port: int,
        timeout: Optional[float] = None,
        local_address: Optional[str] = None,
        socket_options: Optional[Iterable[object]] = None,
    ) -> httpcore.AsyncNetworkStream:
        target_host = self._pinned_ip if host == self._expected_host else host
        return await self._inner.connect_tcp(
            target_host,
            port,
            timeout=timeout,
            local_address=local_address,
            socket_options=socket_options,
        )

    async def sleep(self, seconds: float) -> None:
        await self._inner.sleep(seconds)


def utc_now() -> datetime:
    """Return current UTC datetime."""
    return datetime.now(timezone.utc)


def ensure_utc(dt: Optional[datetime]) -> Optional[datetime]:
    """Normalize naive datetimes (e.g. from SQLite) to UTC-aware."""
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def sync_website_alerts(
    db: Session,
    website: Website,
    status_detail: str,
    error_message: Optional[str],
    now: datetime,
) -> None:
    """Manage alerts based on classified monitoring status."""
    open_alerts = (
        db.query(Alert)
        .filter(Alert.website_id == website.id, Alert.is_resolved.is_(False))
        .all()
    )

    if status_detail == "online":
        for alert in open_alerts:
            alert.is_resolved = True
            alert.resolved_at = now
        return

    if status_detail == "ssrf_blocked":
        title = f"SSRF protection blocked {website.name}"
        if not any(a.title == title for a in open_alerts):
            db.add(
                Alert(
                    website_id=website.id,
                    severity="warning",
                    title=title,
                    message=error_message or f"Security policy blocked check for {website.url}",
                    is_resolved=False,
                )
            )
        return

    if not open_alerts:
        db.add(
            Alert(
                website_id=website.id,
                severity="critical",
                title=f"{website.name} is offline",
                message=error_message or f"Health check failed for {website.url}",
                is_resolved=False,
            )
        )


def record_check_result(
    db: Session,
    website: Website,
    *,
    is_online: bool,
    status_detail: Optional[str] = None,
    status_code: Optional[int],
    response_time_ms: Optional[float],
    error_message: Optional[str],
    checked_by: str,
    checked_at: Optional[datetime] = None,
) -> MonitoringResult:
    """Persist a MonitoringResult and update the Website's latest status fields."""
    now = ensure_utc(checked_at) or utc_now()
    resolved_status = status_detail or ("online" if is_online else "offline")

    result = MonitoringResult(
        website_id=website.id,
        is_online=is_online,
        status_detail=resolved_status,
        status_code=status_code,
        response_time_ms=response_time_ms,
        error_message=error_message,
        checked_by=checked_by,
        checked_at=now,
    )
    db.add(result)

    website.status = resolved_status
    website.last_status_code = status_code
    website.last_response_time_ms = response_time_ms
    website.last_error = error_message
    website.last_checked_at = now

    sync_website_alerts(db, website, resolved_status, error_message, now)

    if (
        is_online
        and response_time_ms is not None
        and response_time_ms >= HIGH_RESPONSE_TIME_MS
    ):
        existing_slow = (
            db.query(Alert)
            .filter(
                Alert.website_id == website.id,
                Alert.title == f"High response time on {website.name}",
                Alert.is_resolved.is_(False),
            )
            .first()
        )
        if existing_slow is None:
            db.add(
                Alert(
                    website_id=website.id,
                    severity="warning",
                    title=f"High response time on {website.name}",
                    message=(
                        f"Measured latency {response_time_ms:.1f} ms "
                        f"(>= {HIGH_RESPONSE_TIME_MS} ms)."
                    ),
                )
            )

    db.commit()
    db.refresh(result)
    db.refresh(website)

    try:
        from app.services.hung_snapshot_service import (
            evaluate_health_timeout_for_snapshot,
            record_health_recovery,
        )

        if resolved_status == "timeout":
            evaluate_health_timeout_for_snapshot(
                db,
                target_name=website.name,
                status_detail="timeout",
                error_message=error_message,
                website_id=website.id,
                timeout_ms=response_time_ms,
            )
        elif is_online:
            record_health_recovery(
                db,
                target_name=website.name,
                website_id=website.id,
            )
    except Exception:
        pass

    return result


async def _fetch_with_pinned_ip(
    url: str,
    pinned_ip: str,
    timeout: httpx.Timeout,
    headers: dict,
) -> httpx.Response:
    """Execute a single GET request pinning TCP connection to pinned_ip."""
    hostname = urlparse(url).hostname or ""
    transport = httpx.AsyncHTTPTransport(verify=True)
    transport._pool._network_backend = _PinnedIPNetworkBackend(
        transport._pool._network_backend,
        expected_host=hostname,
        pinned_ip=pinned_ip,
    )
    async with httpx.AsyncClient(
        transport=transport,
        timeout=timeout,
        follow_redirects=False,
    ) as client:
        return await client.get(url, headers=headers)


async def check_public_website(db: Session, website: Website) -> MonitoringResult:
    """Perform a real HTTP GET check against a public website with SSRF & redirect protection."""
    if website.target_type != "public":
        raise ValueError(
            "Direct backend HTTP checks are only permitted for 'public' targets. "
            "Localhost and local network targets must be checked by the local agent."
        )

    is_online = False
    status_detail = "error"
    status_code: Optional[int] = None
    response_time_ms: Optional[float] = None
    error_message: Optional[str] = None

    timeout = httpx.Timeout(10.0, connect=5.0)
    headers = {"User-Agent": "TachyonPulse-Monitor/1.0"}
    current_url = website.url

    try:
        start = time.perf_counter()
        response: Optional[httpx.Response] = None

        for hop in range(MAX_REDIRECTS + 1):
            validate_target_url(current_url, "public")
            validated_ips = await asyncio.to_thread(
                resolve_and_validate_public_ips, current_url
            )
            pinned_ip = validated_ips[0]

            response = await _fetch_with_pinned_ip(
                current_url, pinned_ip, timeout, headers
            )

            if response.status_code in REDIRECT_STATUS_CODES:
                location = response.headers.get("location")
                if not location:
                    break
                if hop == MAX_REDIRECTS:
                    raise httpx.TooManyRedirects(
                        f"Exceeded maximum redirects ({MAX_REDIRECTS})."
                    )
                current_url = urljoin(current_url, location)
                continue
            break

        elapsed_ms = round((time.perf_counter() - start) * 1000.0, 2)
        if response is not None:
            status_code = response.status_code
            response_time_ms = elapsed_ms
            if 200 <= response.status_code < 400:
                is_online = True
                status_detail = "online"
            else:
                status_detail = "offline"
                error_message = f"HTTP {response.status_code} response received."

    except SSRFBlockedError as exc:
        status_detail = "ssrf_blocked"
        error_message = str(exc)
    except DNSResolutionError as exc:
        status_detail = "dns_failed"
        error_message = str(exc)
    except httpx.TimeoutException:
        status_detail = "timeout"
        error_message = "Request timed out after 10s."
    except httpx.ConnectError as exc:
        status_detail = "offline"
        error_message = f"Connection failed: {exc}"
    except httpx.RequestError as exc:
        status_detail = "error"
        error_message = f"HTTP request error: {exc}"
    except ValueError as exc:
        status_detail = "ssrf_blocked"
        error_message = str(exc)
    except Exception as exc:
        status_detail = "error"
        error_message = f"Unexpected check error: {exc}"

    return record_check_result(
        db,
        website,
        is_online=is_online,
        status_detail=status_detail,
        status_code=status_code,
        response_time_ms=response_time_ms,
        error_message=error_message,
        checked_by="backend",
    )


def refresh_agent_connection_states(db: Session) -> None:
    """Mark agents disconnected if their heartbeat is older than the threshold."""
    settings = get_settings()
    cutoff = utc_now() - timedelta(seconds=settings.AGENT_OFFLINE_THRESHOLD_SECONDS)
    agents = db.query(Agent).filter(Agent.status == "connected").all()
    changed = False

    for agent in agents:
        last_seen = ensure_utc(agent.last_seen_at)
        if last_seen is None or last_seen < cutoff:
            agent.status = "disconnected"
            changed = True
            existing_disc = (
                db.query(Alert)
                .filter(
                    Alert.agent_id == agent.id,
                    Alert.title == f"Agent disconnected: {agent.name}",
                    Alert.is_resolved.is_(False),
                )
                .first()
            )
            if existing_disc is None:
                db.add(
                    Alert(
                        agent_id=agent.id,
                        severity="warning",
                        title=f"Agent disconnected: {agent.name}",
                        message=(
                            f"No heartbeat received from {agent.name} within "
                            f"{settings.AGENT_OFFLINE_THRESHOLD_SECONDS}s."
                        ),
                    )
                )

    if changed:
        connected_count = db.query(Agent).filter(Agent.status == "connected").count()
        if connected_count == 0:
            local_sites = (
                db.query(Website)
                .filter(Website.target_type.in_(["localhost", "local_network"]))
                .all()
            )
            for site in local_sites:
                if site.status != "agent_offline":
                    site.status = "agent_offline"
                    site.last_error = "Local monitoring agent disconnected."
        db.commit()


async def run_monitor_cycle() -> None:
    """Execute one monitoring pass for due public websites and stale agents."""
    if db_session.SessionLocal is None:
        return

    db = db_session.SessionLocal()
    try:
        refresh_agent_connection_states(db)

        now = utc_now()
        public_sites = (
            db.query(Website).filter(Website.target_type == "public").all()
        )
        for site in public_sites:
            last_checked = ensure_utc(site.last_checked_at)
            if (
                last_checked is None
                or (now - last_checked).total_seconds() >= site.interval_seconds
            ):
                await check_public_website(db, site)
    except Exception as exc:
        logger.exception("Error in background monitor cycle: %s", exc)
    finally:
        db.close()


async def monitoring_loop(stop_event: asyncio.Event) -> None:
    """Background loop that periodically triggers website checks."""
    settings = get_settings()
    while not stop_event.is_set():
        await run_monitor_cycle()
        try:
            await asyncio.wait_for(
                stop_event.wait(),
                timeout=float(settings.MONITOR_TICK_SECONDS),
            )
        except asyncio.TimeoutError:
            continue
