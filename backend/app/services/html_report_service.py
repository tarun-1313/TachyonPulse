"""Self-contained, offline-ready, XSS-sanitized HTML Performance Report generator."""

from datetime import timedelta
import html
from typing import Any, Dict, List, Optional

from sqlalchemy.orm import Session

from app.models.agent import Agent
from app.models.agent_metric import AgentMetric
from app.models.apm import (
    HungProcessSnapshot,
    Incident,
    PerformanceRecommendation,
    Trace,
)
from app.models.monitoring_result import MonitoringResult
from app.models.profiling import (
    BlockingFinding,
    ProfilingComparison,
    ProfilingComparisonResult,
    ProfilingSession,
)
from app.models.website import Website
from app.services.monitor_service import utc_now

REPORT_TITLES = {
    "availability": "Website Availability Report",
    "performance": "Application Performance Report",
    "profiling": "Python Profiling Report",
    "blocking": "Event Loop Blocking Report",
    "hung_snapshots": "Hung-Process Diagnostic Report",
    "differential": "Differential Analysis Report",
    "tracing": "Distributed Request Tracing Report",
    "overall": "Overall Performance Summary",
}


def _esc(val: Any) -> str:
    return html.escape("" if val is None else str(val), quote=True)


def _severity_badge(sev: str) -> str:
    s = (sev or "info").lower()
    cls = "badge-critical" if s == "critical" else "badge-warning" if s == "warning" else "badge-ok"
    return f'<span class="badge {cls}">{_esc(s.upper())}</span>'


def generate_html_report(
    db: Session,
    *,
    report_type: str = "overall",
    app_name: Optional[str] = None,
    days: int = 7,
) -> str:
    """
    Generate a standalone, print-friendly, sanitized HTML performance report
    from real PostgreSQL monitoring and profiling telemetry.
    """
    rtype = report_type if report_type in REPORT_TITLES else "overall"
    title = REPORT_TITLES[rtype]
    now = utc_now()
    cutoff = now - timedelta(days=max(1, days))
    app_filter = app_name.strip() if app_name and app_name.strip() else None

    include_all = rtype == "overall"
    sections: List[str] = []

    # 1. Website Availability Section
    if include_all or rtype in {"availability", "performance"}:
        w_q = db.query(Website)
        if app_filter:
            w_q = w_q.filter(Website.name.ilike(f"%{app_filter}%"))
        sites = w_q.order_by(Website.name.asc()).all()
        if sites:
            rows_html = []
            for s in sites:
                checks = (
                    db.query(MonitoringResult)
                    .filter(
                        MonitoringResult.website_id == s.id,
                        MonitoringResult.checked_at >= cutoff,
                        MonitoringResult.status_detail != "ssrf_blocked",
                    )
                    .all()
                )
                total = len(checks)
                ok = sum(1 for c in checks if c.is_online)
                lats = [c.response_time_ms for c in checks if c.response_time_ms is not None]
                avail = f"{(ok / total) * 100:.2f}%" if total else "N/A"
                avg_lat = f"{sum(lats) / len(lats):.1f} ms" if lats else "N/A"
                rows_html.append(
                    f"<tr><td>{_esc(s.name)}</td><td><code>{_esc(s.url)}</code></td>"
                    f"<td>{_esc(s.status)}</td><td>{total}</td><td>{avail}</td><td>{avg_lat}</td></tr>"
                )
            sections.append(
                "<section><h2>Website Availability &amp; Latency</h2>"
                "<table><thead><tr><th>Target</th><th>URL</th><th>Status</th><th>Checks</th><th>Availability</th><th>Avg Latency</th></tr></thead>"
                f"<tbody>{''.join(rows_html)}</tbody></table></section>"
            )

    # 2. Python Agents & Process Metrics
    if include_all or rtype in {"performance", "profiling"}:
        a_q = db.query(Agent)
        if app_filter:
            a_q = a_q.filter(Agent.name.ilike(f"%{app_filter}%"))
        agents = a_q.order_by(Agent.last_seen_at.desc()).all()
        if agents:
            rows_html = []
            for ag in agents:
                latest_m = (
                    db.query(AgentMetric)
                    .filter(AgentMetric.agent_id == ag.id, AgentMetric.recorded_at >= cutoff)
                    .order_by(AgentMetric.recorded_at.desc())
                    .first()
                )
                cpu = f"{latest_m.cpu_percent:.1f}%" if latest_m else "N/A"
                mem = f"{latest_m.memory_mb:.1f} MB" if latest_m else "N/A"
                lag = (
                    f"{latest_m.event_loop_delay_ms:.1f} ms"
                    if latest_m and latest_m.event_loop_delay_ms is not None
                    else "N/A"
                )
                rows_html.append(
                    f"<tr><td>{_esc(ag.name)}</td><td>{ag.pid or 'N/A'}</td><td>{_esc(ag.status)}</td>"
                    f"<td>{cpu}</td><td>{mem}</td><td>{lag}</td></tr>"
                )
            sections.append(
                "<section><h2>Python Application Agents &amp; Resources</h2>"
                "<table><thead><tr><th>Agent</th><th>PID</th><th>Status</th><th>CPU</th><th>RSS Memory</th><th>Event-Loop Lag</th></tr></thead>"
                f"<tbody>{''.join(rows_html)}</tbody></table></section>"
            )

    # 3. Blocking Findings
    if include_all or rtype in {"blocking", "profiling"}:
        findings = (
            db.query(BlockingFinding)
            .filter(BlockingFinding.detected_at >= cutoff)
            .order_by(BlockingFinding.detected_at.desc())
            .limit(30)
            .all()
        )
        if findings:
            rows_html = [
                f"<tr><td>{_severity_badge(f.severity)}</td><td><code>{_esc(f.function_name)}</code></td>"
                f"<td><code>{_esc(f.blocking_call)}</code></td><td><code>{_esc(f.filename)}:{f.line_number}</code></td>"
                f"<td>{f.observed_delay_ms:.1f} ms</td></tr>"
                for f in findings
            ]
            sections.append(
                "<section><h2>Event-Loop Blocking Findings</h2>"
                "<table><thead><tr><th>Severity</th><th>Function</th><th>Call</th><th>Location</th><th>Delay</th></tr></thead>"
                f"<tbody>{''.join(rows_html)}</tbody></table></section>"
            )

    # 4. Hung-Process Snapshots
    if include_all or rtype == "hung_snapshots":
        snaps = (
            db.query(HungProcessSnapshot)
            .filter(HungProcessSnapshot.triggered_at >= cutoff)
            .order_by(HungProcessSnapshot.triggered_at.desc())
            .limit(20)
            .all()
        )
        if snaps:
            rows_html = [
                f"<tr><td>#{s.id}</td><td>{_esc(s.application_name)}</td><td>{s.process_id or 'N/A'}</td>"
                f"<td>{_esc(s.status)}</td><td>{_esc(s.trigger_reason)}</td>"
                f"<td>{s.thread_count} threads / {s.coroutine_count} tasks</td></tr>"
                for s in snaps
            ]
            sections.append(
                "<section><h2>Hung-Process Diagnostic Snapshots</h2>"
                "<table><thead><tr><th>ID</th><th>Application</th><th>PID</th><th>Status</th><th>Trigger</th><th>Captured</th></tr></thead>"
                f"<tbody>{''.join(rows_html)}</tbody></table></section>"
            )

    # 5. Distributed Traces
    if include_all or rtype in {"tracing", "performance"}:
        traces = (
            db.query(Trace)
            .filter(Trace.started_at >= cutoff)
            .order_by(Trace.started_at.desc())
            .limit(25)
            .all()
        )
        if traces:
            rows_html = [
                f"<tr><td><code>{_esc(t.trace_id)}</code></td><td>{_esc(t.root_operation)}</td>"
                f"<td>{t.status_code or 'N/A'}</td><td>{t.duration_ms:.2f} ms</td>"
                f"<td>{'ERROR' if t.has_error else 'OK'}</td></tr>"
                for t in traces
            ]
            sections.append(
                "<section><h2>Distributed Request Traces</h2>"
                "<table><thead><tr><th>Trace ID</th><th>Operation</th><th>HTTP</th><th>Duration</th><th>Status</th></tr></thead>"
                f"<tbody>{''.join(rows_html)}</tbody></table></section>"
            )

    # 6. Differential Analysis
    if include_all or rtype == "differential":
        comps = (
            db.query(ProfilingComparison)
            .filter(ProfilingComparison.created_at >= cutoff)
            .order_by(ProfilingComparison.created_at.desc())
            .limit(10)
            .all()
        )
        if comps:
            rows_html = []
            for c in comps:
                c_rows = (
                    db.query(ProfilingComparisonResult)
                    .filter(ProfilingComparisonResult.comparison_id == c.id)
                    .all()
                )
                reg_cnt = sum(1 for r in c_rows if r.classification == "REGRESSED")
                imp_cnt = sum(1 for r in c_rows if r.classification == "IMPROVED")
                new_cnt = sum(1 for r in c_rows if r.classification == "NEW")
                rem_cnt = sum(1 for r in c_rows if r.classification == "REMOVED")
                rows_html.append(
                    f"<tr><td>#{c.id}</td><td>#{c.baseline_snapshot_id} vs #{c.comparison_snapshot_id}</td>"
                    f"<td>{reg_cnt}</td><td>{imp_cnt}</td><td>{new_cnt}</td><td>{rem_cnt}</td></tr>"
                )
            sections.append(
                "<section><h2>Differential Analysis Comparisons</h2>"
                "<table><thead><tr><th>ID</th><th>Snapshots</th><th>Regressed</th><th>Improved</th><th>New</th><th>Removed</th></tr></thead>"
                f"<tbody>{''.join(rows_html)}</tbody></table></section>"
            )

    # 7. Incidents & Recommendations
    if include_all or rtype in {"performance", "overall"}:
        recs = (
            db.query(PerformanceRecommendation)
            .filter(PerformanceRecommendation.status == "active")
            .order_by(PerformanceRecommendation.updated_at.desc())
            .limit(15)
            .all()
        )
        if recs:
            rows_html = [
                f"<tr><td>{_severity_badge(r.severity)}</td><td>{_esc(r.finding_type)}</td>"
                f"<td>{_esc(r.title)}</td><td><code>{_esc(r.affected_function or '')}</code></td></tr>"
                for r in recs
            ]
            sections.append(
                "<section><h2>Active Performance Recommendations</h2>"
                "<table><thead><tr><th>Severity</th><th>Evidence</th><th>Finding</th><th>Function</th></tr></thead>"
                f"<tbody>{''.join(rows_html)}</tbody></table></section>"
            )

    body_content = (
        "".join(sections)
        if sections
        else "<section><p>No recorded monitoring or profiling data matched the selected report window.</p></section>"
    )

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>TachyonPulse — {_esc(title)}</title>
  <style>
    :root {{ --bg: #080d18; --card: #111c2d; --text: #e5ecf5; --muted: #8d9cb5; --accent: #45d6c5; --border: #1e2d44; }}
    * {{ box-sizing: border-box; }}
    body {{ margin: 0; padding: 32px; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: var(--bg); color: var(--text); line-height: 1.5; }}
    header {{ border-bottom: 1px solid var(--border); padding-bottom: 16px; margin-bottom: 24px; }}
    h1 {{ margin: 0 0 6px 0; font-size: 24px; color: var(--accent); }}
    .meta {{ color: var(--muted); font-size: 13px; }}
    section {{ background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 20px; margin-bottom: 20px; }}
    h2 {{ margin: 0 0 12px 0; font-size: 16px; color: var(--text); }}
    table {{ width: 100%; border-collapse: collapse; font-size: 13px; }}
    th, td {{ text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--border); }}
    th {{ color: var(--muted); font-weight: 600; font-size: 11px; text-transform: uppercase; }}
    code {{ background: rgba(255,255,255,0.06); padding: 2px 5px; border-radius: 4px; font-size: 12px; }}
    .badge {{ display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 600; }}
    .badge-critical {{ background: rgba(241,109,131,0.18); color: #f16d83; }}
    .badge-warning {{ background: rgba(245,184,91,0.18); color: #f5b85b; }}
    .badge-ok {{ background: rgba(69,214,197,0.18); color: #45d6c5; }}
    @media print {{
      body {{ background: #ffffff; color: #172b3a; padding: 16px; }}
      section {{ background: #ffffff; border-color: #d5dee6; break-inside: avoid; }}
      h1 {{ color: #087e8b; }}
      .meta, th {{ color: #52637a; }}
      td, th {{ border-color: #e3e9ed; }}
      code {{ background: #f4f7f8; }}
    }}
  </style>
</head>
<body>
  <header>
    <h1>TachyonPulse — {_esc(title)}</h1>
    <div class="meta">
      Generated: {_esc(now.isoformat())} &middot; Window: Last {int(days)} day(s){f" &middot; Filter: {_esc(app_filter)}" if app_filter else ""}
    </div>
  </header>
  {body_content}
</body>
</html>"""
