"""Real HTTP website monitoring service, alert lifecycle, and background scheduler."""

import asyncio
from datetime import datetime, timedelta, timezone
import logging
import time
from typing import Optional

import httpx
from sqlalchemy.orm import Session

from app.core.config import get_settings
import app.db.session as db_session
from app.models.agent import Agent
from app.models.alert import Alert
from app.models.monitoring_result import MonitoringResult
from app.models.website import Website
from app.utils.ssrf import assert_public_hostname_safe

logger = logging.getLogger(__name__)

HIGH_RESPONSE_TIME_MS = 2000.0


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
    is_online: bool,
    error_message: Optional[str],
    now: datetime,
) -> None:
    """Open an alert when a website goes offline; resolve open alerts on recovery."""
    open_alerts = (
        db.query(Alert)
        .filter(Alert.website_id == website.id, Alert.is_resolved.is_(False))
        .all()
    )

    if not is_online:
        if not open_alerts:
            alert = Alert(
                website_id=website.id,
                severity="critical",
                title=f"{website.name} is offline",
                message=error_message or f"Health check failed for {website.url}",
                is_resolved=False,
            )
            db.add(alert)
    else:
        for alert in open_alerts:
            alert.is_resolved = True
            alert.resolved_at = now


def record_check_result(
    db: Session,
    website: Website,
    *,
    is_online: bool,
    status_code: Optional[int],
    response_time_ms: Optional[float],
    error_message: Optional[str],
    checked_by: str,
    checked_at: Optional[datetime] = None,
) -> MonitoringResult:
    """Persist a MonitoringResult and update the Website's latest status fields."""
    now = ensure_utc(checked_at) or utc_now()

    result = MonitoringResult(
        website_id=website.id,
        is_online=is_online,
        status_code=status_code,
        response_time_ms=response_time_ms,
        error_message=error_message,
        checked_by=checked_by,
        checked_at=now,
    )
    db.add(result)

    website.status = "online" if is_online else "offline"
    website.last_status_code = status_code
    website.last_response_time_ms = response_time_ms
    website.last_error = error_message
    website.last_checked_at = now

    sync_website_alerts(db, website, is_online, error_message, now)

    if is_online and response_time_ms is not None and response_time_ms >= HIGH_RESPONSE_TIME_MS:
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
    return result


async def check_public_website(db: Session, website: Website) -> MonitoringResult:
    """Perform a real HTTP GET check against a public website with SSRF protection."""
    if website.target_type != "public":
        raise ValueError(
            "Direct backend HTTP checks are only permitted for 'public' targets. "
            "Localhost and local network targets must be checked by the local agent."
        )

    is_online = False
    status_code: Optional[int] = None
    response_time_ms: Optional[float] = None
    error_message: Optional[str] = None

    try:
        # Enforce SSRF check in a worker thread so DNS never blocks the event loop
        await asyncio.to_thread(assert_public_hostname_safe, website.url)

        timeout = httpx.Timeout(10.0, connect=5.0)
        headers = {"User-Agent": "TachyonPulse-Monitor/1.0"}
        start = time.perf_counter()
        async with httpx.AsyncClient(
            timeout=timeout,
            follow_redirects=True,
        ) as client:
            response = await client.get(website.url, headers=headers)
        elapsed_ms = round((time.perf_counter() - start) * 1000.0, 2)

        status_code = response.status_code
        response_time_ms = elapsed_ms
        if 200 <= response.status_code < 400:
            is_online = True
        else:
            error_message = f"HTTP {response.status_code} response received."
    except ValueError as exc:
        error_message = str(exc)
    except httpx.TimeoutException:
        error_message = "Request timed out after 10s."
    except httpx.ConnectError as exc:
        error_message = f"Connection failed: {exc}"
    except httpx.RequestError as exc:
        error_message = f"HTTP request error: {exc}"
    except Exception as exc:
        error_message = f"Unexpected check error: {exc}"

    return record_check_result(
        db,
        website,
        is_online=is_online,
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
                        message=f"No heartbeat received from {agent.name} within {settings.AGENT_OFFLINE_THRESHOLD_SECONDS}s.",
                    )
                )

    if changed:
        # Also mark local targets as agent_offline if no agent is connected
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
            if last_checked is None or (now - last_checked).total_seconds() >= site.interval_seconds:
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
