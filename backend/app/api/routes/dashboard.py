"""Dashboard summary, real chart series, and availability reports routes."""

from collections import defaultdict
from datetime import timedelta
from typing import Dict, List, Optional

from fastapi import APIRouter, Depends, Query
from fastapi.responses import HTMLResponse
from sqlalchemy.orm import Session

from app.db.session import check_database_connection, get_db
from app.models.agent import Agent
from app.models.alert import Alert
from app.models.apm import Incident
from app.models.monitoring_result import MonitoringResult
from app.models.website import Website
from app.schemas.dashboard import (
    ActivityItem,
    AvailabilityPoint,
    DashboardCharts,
    DashboardSummary,
    ResponseTimePoint,
    WebsiteReportRow,
)
from app.services.monitor_service import (
    ensure_utc,
    refresh_agent_connection_states,
    utc_now,
)

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/summary", response_model=DashboardSummary)
def get_dashboard_summary(db: Session = Depends(get_db)) -> DashboardSummary:
    """Return real aggregated metrics from PostgreSQL/SQLAlchemy."""
    refresh_agent_connection_states(db)

    websites = db.query(Website).all()
    total_websites = len(websites)
    websites_online = sum(1 for w in websites if w.status == "online")
    websites_offline = sum(
        1
        for w in websites
        if w.status in {"offline", "dns_failed", "timeout", "error"}
    )

    measured_times = [
        r.response_time_ms
        for r in db.query(MonitoringResult)
        .filter(MonitoringResult.response_time_ms.is_not(None))
        .order_by(MonitoringResult.checked_at.desc())
        .limit(100)
        .all()
    ]
    avg_response = (
        round(sum(measured_times) / len(measured_times), 2)
        if measured_times
        else None
    )

    total_agents = db.query(Agent).count()
    connected_agents = db.query(Agent).filter(Agent.status == "connected").count()
    active_alerts = db.query(Alert).filter(Alert.is_resolved.is_(False)).count()
    open_incidents = (
        db.query(Incident)
        .filter(Incident.status.in_(["open", "acknowledged"]))
        .count()
    )

    return DashboardSummary(
        total_websites=total_websites,
        websites_online=websites_online,
        websites_offline=websites_offline,
        avg_response_time_ms=avg_response,
        connected_agents=connected_agents,
        total_agents=total_agents,
        active_alerts=active_alerts,
        open_incidents=open_incidents,
        database_connected=check_database_connection(),
    )


@router.get("/charts", response_model=DashboardCharts)
def get_dashboard_charts(db: Session = Depends(get_db)) -> DashboardCharts:
    """Return real response-time series, 7-day availability, and recent activity."""
    recent_checks = (
        db.query(MonitoringResult)
        .order_by(MonitoringResult.checked_at.desc())
        .limit(30)
        .all()
    )
    website_map: Dict[int, str] = {
        w.id: w.name for w in db.query(Website).all()
    }

    response_time_series: List[ResponseTimePoint] = []
    for check in reversed(recent_checks):
        if check.response_time_ms is not None:
            dt = ensure_utc(check.checked_at)
            response_time_series.append(
                ResponseTimePoint(
                    time=dt.strftime("%H:%M:%S") if dt else "",
                    ms=round(check.response_time_ms, 2),
                    website_name=website_map.get(check.website_id, f"Site #{check.website_id}"),
                )
            )

    # 7-day availability aggregation from actual MonitoringResult rows (excluding SSRF-blocked)
    cutoff = utc_now() - timedelta(days=7)
    week_checks = (
        db.query(MonitoringResult)
        .filter(
            MonitoringResult.checked_at >= cutoff,
            MonitoringResult.status_detail != "ssrf_blocked",
        )
        .order_by(MonitoringResult.checked_at.asc())
        .all()
    )
    day_buckets: Dict[str, List[bool]] = defaultdict(list)
    for check in week_checks:
        dt = ensure_utc(check.checked_at)
        if dt is not None:
            day_buckets[dt.strftime("%Y-%m-%d")].append(check.is_online)

    availability_history: List[AvailabilityPoint] = []
    for day_key, statuses in day_buckets.items():
        uptime = round((sum(1 for s in statuses if s) / len(statuses)) * 100.0, 2)
        availability_history.append(
            AvailabilityPoint(
                day=day_key[5:],  # MM-DD
                uptime=uptime,
                checks=len(statuses),
            )
        )

    # Real recent activity from latest alerts + monitoring checks
    recent_activity: List[ActivityItem] = []
    latest_alerts = (
        db.query(Alert).order_by(Alert.created_at.desc()).limit(5).all()
    )
    for alert in latest_alerts:
        recent_activity.append(
            ActivityItem(
                id=f"alert-{alert.id}",
                title=alert.title,
                detail=alert.message,
                time=ensure_utc(alert.created_at) or utc_now(),
                type="success" if alert.is_resolved else "warning",
            )
        )

    for check in recent_checks[:8]:
        site_name = website_map.get(check.website_id, f"Website #{check.website_id}")
        detail = (
            f"HTTP {check.status_code} in {check.response_time_ms} ms ({check.checked_by})"
            if check.is_online
            else (check.error_message or "Check failed")
        )
        recent_activity.append(
            ActivityItem(
                id=f"check-{check.id}",
                title=f"{site_name} — {'Online' if check.is_online else 'Offline'}",
                detail=detail,
                time=ensure_utc(check.checked_at) or utc_now(),
                type="success" if check.is_online else "warning",
            )
        )

    recent_activity.sort(key=lambda item: item.time, reverse=True)

    return DashboardCharts(
        response_time_series=response_time_series,
        availability_history=availability_history,
        recent_activity=recent_activity[:10],
    )


@router.get("/reports", response_model=List[WebsiteReportRow])
def get_monitoring_reports(
    days: Optional[int] = Query(default=7, ge=1, le=365),
    db: Session = Depends(get_db),
) -> List[WebsiteReportRow]:
    """Return real per-website availability and latency statistics for a reporting window."""
    websites = db.query(Website).order_by(Website.name.asc()).all()
    rows: List[WebsiteReportRow] = []
    cutoff = utc_now() - timedelta(days=days) if days else None

    for site in websites:
        q = db.query(MonitoringResult).filter(
            MonitoringResult.website_id == site.id,
            MonitoringResult.status_detail != "ssrf_blocked",
        )
        if cutoff is not None:
            q = q.filter(MonitoringResult.checked_at >= cutoff)
        results = q.all()
        total = len(results)
        online = sum(1 for r in results if r.is_online)
        failed = total - online
        latencies = [r.response_time_ms for r in results if r.response_time_ms is not None]

        rows.append(
            WebsiteReportRow(
                website_id=site.id,
                name=site.name,
                url=site.url,
                target_type=site.target_type,
                status=site.status,
                total_checks=total,
                online_checks=online,
                failed_checks=failed,
                availability_percent=round((online / total) * 100.0, 2) if total else None,
                avg_response_time_ms=round(sum(latencies) / len(latencies), 2) if latencies else None,
                min_response_time_ms=round(min(latencies), 2) if latencies else None,
                max_response_time_ms=round(max(latencies), 2) if latencies else None,
                last_checked_at=site.last_checked_at,
            )
        )

    return rows


@router.get("/reports/export", response_class=HTMLResponse)
def export_html_report(
    report_type: str = Query(default="overall"),
    app_name: Optional[str] = Query(default=None),
    days: int = Query(default=7, ge=1, le=365),
    download: bool = Query(default=False),
    db: Session = Depends(get_db),
) -> HTMLResponse:
    """Generate a standalone, offline-ready, sanitized HTML performance report."""
    from app.services.html_report_service import generate_html_report

    html_body = generate_html_report(
        db, report_type=report_type, app_name=app_name, days=days
    )
    headers = {}
    if download:
        safe_type = "".join(c for c in report_type if c.isalnum() or c in {"-", "_"}) or "overall"
        headers["Content-Disposition"] = (
            f'attachment; filename="tachyonpulse-{safe_type}-report.html"'
        )
    return HTMLResponse(content=html_body, headers=headers)
