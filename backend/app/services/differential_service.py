"""Differential profiling analysis engine comparing Commit A vs Commit B snapshots."""

import json
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from sqlalchemy.orm import Session

from app.models.profiling import (
    FlamegraphProfile,
    ProfilingComparison,
    ProfilingComparisonResult,
    ProfilingSession,
    ProfilingSnapshot,
    StackSample,
)
from app.schemas.differential import (
    ComparisonResponse,
    ComparisonResultItem,
    ComparisonSummary,
    SnapshotCreateRequest,
    SnapshotDetailResponse,
    SnapshotFunctionAggregate,
    SnapshotResponse,
)
from app.services.monitor_service import utc_now

CLASSIFICATION_ORDER = {
    "REGRESSED": 0,
    "NEW": 1,
    "IMPROVED": 2,
    "UNCHANGED": 3,
    "REMOVED": 4,
}

WAIT_FUNCTION_MARKERS = {
    "select",
    "_poll",
    "poll",
    "wait",
    "sleep",
    "FutureIter",
    "accept",
    "recv",
    "recv_into",
    "epoll_wait",
    "kqueue",
}


def _is_wait_sample(stack_type: str, function_name: str, call_stack: str) -> bool:
    """Distinguish async/thread waiting samples from active CPU execution samples."""
    if stack_type and stack_type.startswith("async"):
        return True
    fn_base = (function_name or "").split(":", 1)[0].strip()
    if fn_base in WAIT_FUNCTION_MARKERS:
        return True
    if call_stack:
        leaf = call_stack.split(";")[-1].split(":", 1)[0].strip()
        if leaf in WAIT_FUNCTION_MARKERS:
            return True
    return False


def _derive_module_name(filename: str) -> str:
    """Derive a readable module identifier from a source file path."""
    if not filename:
        return "unknown"
    path = Path(filename)
    parts = [p for p in path.parts if p not in ("/", "\\", "")]
    if len(parts) >= 2:
        return f"{parts[-2]}/{parts[-1]}"
    return path.name or filename


def aggregate_samples_by_function(
    samples: List[StackSample],
) -> Tuple[List[Dict[str, Any]], int, float]:
    """
    Aggregate normalized StackSample rows by stable identity
    (function_name, filename, line_number).
    """
    buckets: Dict[Tuple[str, str, int], Dict[str, Any]] = {}
    total_samples = len(samples)

    for sample in samples:
        fn = sample.function_name or "unknown"
        fname = sample.filename or "unknown"
        line = int(sample.line_number or 0)
        key = (fn, fname, line)

        if key not in buckets:
            buckets[key] = {
                "function_name": fn,
                "filename": fname,
                "line_number": line,
                "module_name": _derive_module_name(fname),
                "sample_weight": 0.0,
                "cpu_weight": 0.0,
                "wait_weight": 0.0,
                "stack_context": sample.call_stack or "",
            }
        buckets[key]["sample_weight"] += 1.0
        if _is_wait_sample(sample.stack_type, fn, sample.call_stack or ""):
            buckets[key]["wait_weight"] += 1.0
        else:
            buckets[key]["cpu_weight"] += 1.0

    total_weight = sum(b["sample_weight"] for b in buckets.values())
    aggregates: List[Dict[str, Any]] = []
    for item in buckets.values():
        share = (item["sample_weight"] / total_weight * 100.0) if total_weight > 0 else 0.0
        item["normalized_share_pct"] = round(share, 4)
        aggregates.append(item)

    aggregates.sort(key=lambda x: x["sample_weight"], reverse=True)
    return aggregates, total_samples, float(total_weight)


def create_snapshot_record(
    db: Session,
    payload: SnapshotCreateRequest,
) -> ProfilingSnapshot:
    """Create and persist a ProfilingSnapshot from a session or explicit aggregates."""
    now = utc_now()
    session: Optional[ProfilingSession] = None
    profile_location: Optional[str] = None
    process_id: Optional[int] = None
    collection_start = now
    collection_end = now
    profiling_mode = payload.profiling_mode or "async_aware"

    if payload.session_id is not None:
        session = (
            db.query(ProfilingSession)
            .filter(ProfilingSession.id == payload.session_id)
            .first()
        )
        if session is None:
            raise ValueError(f"Profiling session {payload.session_id} not found.")

        process_id = session.process_id
        profiling_mode = payload.profiling_mode or session.profiling_mode
        collection_start = session.start_time or now
        collection_end = session.end_time or now

        latest_profile = (
            db.query(FlamegraphProfile)
            .filter(FlamegraphProfile.session_id == session.id)
            .order_by(FlamegraphProfile.created_at.desc())
            .first()
        )
        if latest_profile:
            profile_location = latest_profile.profile_location

        samples = (
            db.query(StackSample)
            .filter(StackSample.session_id == session.id)
            .all()
        )
        aggregates, total_samples, total_weight = aggregate_samples_by_function(samples)
    elif payload.samples is not None:
        raw_items = [s.model_dump() for s in payload.samples]
        total_weight = sum(float(i["sample_weight"]) for i in raw_items)
        total_samples = int(round(total_weight))
        aggregates = []
        for item in raw_items:
            w = float(item["sample_weight"])
            share = (w / total_weight * 100.0) if total_weight > 0 else 0.0
            is_wait = item.get("sample_category") == "wait" or _is_wait_sample(
                "os_thread", item["function_name"], item.get("stack_context") or ""
            )
            cpu_w = (
                float(item["cpu_weight"])
                if item.get("cpu_weight") is not None
                else (0.0 if is_wait else w)
            )
            wait_w = (
                float(item["wait_weight"])
                if item.get("wait_weight") is not None
                else (w if is_wait else 0.0)
            )
            aggregates.append(
                {
                    "function_name": item["function_name"],
                    "filename": item["filename"],
                    "line_number": int(item.get("line_number", 0)),
                    "module_name": item.get("module_name") or _derive_module_name(item["filename"]),
                    "sample_weight": w,
                    "cpu_weight": cpu_w,
                    "wait_weight": wait_w,
                    "normalized_share_pct": round(share, 4),
                    "stack_context": item.get("stack_context") or "",
                }
            )
    else:
        raise ValueError("Either session_id or samples must be provided to create a snapshot.")

    duration = (
        float(payload.collection_duration)
        if payload.collection_duration is not None
        else max(0.0, (collection_end - collection_start).total_seconds())
    )

    snapshot = ProfilingSnapshot(
        session_id=session.id if session else None,
        commit_label=payload.commit_label.strip(),
        application_name=payload.application_name.strip(),
        process_id=process_id,
        collection_start=collection_start,
        collection_end=collection_end,
        total_samples=total_samples,
        total_cpu_weight=total_weight,
        sampling_frequency=float(payload.sampling_frequency),
        collection_duration=duration,
        profiling_mode=profiling_mode,
        profile_location=profile_location,
        aggregated_functions_json=json.dumps(aggregates),
    )
    db.add(snapshot)
    db.commit()
    db.refresh(snapshot)
    return snapshot


def snapshot_to_response(snapshot: ProfilingSnapshot) -> SnapshotResponse:
    """Convert ORM ProfilingSnapshot to summary response."""
    funcs = json.loads(snapshot.aggregated_functions_json or "[]")
    return SnapshotResponse(
        id=snapshot.id,
        session_id=snapshot.session_id,
        commit_label=snapshot.commit_label,
        application_name=snapshot.application_name,
        process_id=snapshot.process_id,
        collection_start=snapshot.collection_start,
        collection_end=snapshot.collection_end,
        total_samples=snapshot.total_samples,
        total_cpu_weight=snapshot.total_cpu_weight,
        sampling_frequency=snapshot.sampling_frequency,
        collection_duration=snapshot.collection_duration,
        profiling_mode=snapshot.profiling_mode,
        profile_location=snapshot.profile_location,
        function_count=len(funcs),
        created_at=snapshot.created_at,
    )


def snapshot_to_detail(snapshot: ProfilingSnapshot) -> SnapshotDetailResponse:
    """Convert ORM ProfilingSnapshot to detailed response with function list."""
    base = snapshot_to_response(snapshot)
    funcs = [
        SnapshotFunctionAggregate(**f)
        for f in json.loads(snapshot.aggregated_functions_json or "[]")
    ]
    return SnapshotDetailResponse(**base.model_dump(), functions=funcs)


def _extract_mode_weight(func_item: Dict[str, Any], comparison_mode: str) -> float:
    """Select CPU-only, Wait-only, or combined weight for a function aggregate."""
    total_w = float(func_item.get("sample_weight", 0.0))
    if comparison_mode == "cpu":
        if "cpu_weight" in func_item:
            return float(func_item["cpu_weight"])
        is_wait = _is_wait_sample(
            "os_thread",
            func_item.get("function_name", ""),
            func_item.get("stack_context", ""),
        )
        return 0.0 if is_wait else total_w
    if comparison_mode == "wait":
        if "wait_weight" in func_item:
            return float(func_item["wait_weight"])
        is_wait = _is_wait_sample(
            "os_thread",
            func_item.get("function_name", ""),
            func_item.get("stack_context", ""),
        )
        return total_w if is_wait else 0.0
    return total_w


def compare_snapshots(
    db: Session,
    baseline: ProfilingSnapshot,
    comparison: ProfilingSnapshot,
    regression_threshold_pct: float = 5.0,
    comparison_mode: str = "cpu",
) -> ProfilingComparison:
    """
    Compare Commit A (baseline) vs Commit B (comparison) using normalized shares (%)
    so snapshots with different durations or sampling frequencies remain comparable.
    Supports 'cpu' (active CPU samples), 'wait' (async/thread wait samples), and 'all'.
    """
    mode = comparison_mode if comparison_mode in {"cpu", "wait", "all"} else "cpu"
    base_funcs = json.loads(baseline.aggregated_functions_json or "[]")
    comp_funcs = json.loads(comparison.aggregated_functions_json or "[]")

    base_total = sum(_extract_mode_weight(f, mode) for f in base_funcs)
    comp_total = sum(_extract_mode_weight(f, mode) for f in comp_funcs)

    warnings: List[str] = []
    if mode == "cpu" and (
        (base_funcs and base_total == 0) or (comp_funcs and comp_total == 0)
    ):
        warnings.append(
            "One or both snapshots contain only async/thread-wait samples and 0 active CPU samples. "
            "Switch to 'Execution / Wait' or 'All Samples' mode to inspect wait profiles."
        )
    if baseline.profiling_mode != comparison.profiling_mode:
        warnings.append(
            f"Profiling modes differ ({baseline.profiling_mode} vs {comparison.profiling_mode}); "
            "normalized shares are shown for comparison."
        )
    if (
        baseline.sampling_frequency > 0
        and comparison.sampling_frequency > 0
        and abs(baseline.sampling_frequency - comparison.sampling_frequency) > 0.01
    ):
        warnings.append(
            f"Sampling frequencies differ ({baseline.sampling_frequency} Hz vs "
            f"{comparison.sampling_frequency} Hz); weights were normalized to share (%)."
        )
    if not base_funcs or not comp_funcs:
        warnings.append("One or both snapshots contain zero samples.")
    elif 0 < baseline.total_samples < 10 or 0 < comparison.total_samples < 10:
        warnings.append(
            "Low sample count (<10 samples) in one or both snapshots; statistical confidence is limited."
        )

    base_map: Dict[Tuple[str, str, int], Dict[str, Any]] = {}
    for f in base_funcs:
        key = (f["function_name"], f["filename"], int(f.get("line_number", 0)))
        base_map[key] = f

    comp_map: Dict[Tuple[str, str, int], Dict[str, Any]] = {}
    for f in comp_funcs:
        key = (f["function_name"], f["filename"], int(f.get("line_number", 0)))
        comp_map[key] = f

    all_keys = set(base_map.keys()) | set(comp_map.keys())

    counts = {
        "REGRESSED": 0,
        "IMPROVED": 0,
        "UNCHANGED": 0,
        "NEW": 0,
        "REMOVED": 0,
    }
    rows_to_insert: List[ProfilingComparisonResult] = []

    for key in all_keys:
        fn_name, fname, line_no = key
        b_item = base_map.get(key)
        c_item = comp_map.get(key)

        b_weight = _extract_mode_weight(b_item, mode) if b_item else 0.0
        c_weight = _extract_mode_weight(c_item, mode) if c_item else 0.0
        if b_weight == 0.0 and c_weight == 0.0:
            continue

        b_share = round((b_weight / base_total * 100.0), 4) if base_total > 0 else 0.0
        c_share = round((c_weight / comp_total * 100.0), 4) if comp_total > 0 else 0.0
        abs_diff = round(c_share - b_share, 4)

        if b_item is None and c_weight > 0:
            classification = "NEW"
            pct_change: Optional[float] = None
        elif c_item is None and b_weight > 0:
            classification = "REMOVED"
            pct_change = -100.0
        elif b_share == 0.0:
            if c_share > 0.0:
                classification = "NEW"
                pct_change = None
            else:
                classification = "UNCHANGED"
                pct_change = 0.0
        else:
            pct_change = round(((c_share - b_share) / b_share) * 100.0, 2)
            if pct_change >= regression_threshold_pct and abs(abs_diff) >= 0.1:
                classification = "REGRESSED"
            elif pct_change <= -regression_threshold_pct and abs(abs_diff) >= 0.1:
                classification = "IMPROVED"
            else:
                classification = "UNCHANGED"

        counts[classification] += 1
        module_name = (
            (c_item or b_item or {}).get("module_name") or _derive_module_name(fname)
        )
        stack_context = (c_item or b_item or {}).get("stack_context") or ""

        rows_to_insert.append(
            ProfilingComparisonResult(
                function_name=fn_name,
                filename=fname,
                line_number=line_no,
                module_name=module_name,
                baseline_weight=b_weight,
                comparison_weight=c_weight,
                baseline_share_pct=b_share,
                comparison_share_pct=c_share,
                absolute_difference=abs_diff,
                percentage_change=pct_change,
                classification=classification,
                stack_context=stack_context,
            )
        )

    rows_to_insert.sort(
        key=lambda r: (
            CLASSIFICATION_ORDER.get(r.classification, 99),
            -abs(r.absolute_difference),
        )
    )

    summary = {
        "comparison_mode": mode,
        "total_functions": len(rows_to_insert),
        "regressed": counts["REGRESSED"],
        "improved": counts["IMPROVED"],
        "unchanged": counts["UNCHANGED"],
        "new_functions": counts["NEW"],
        "removed_functions": counts["REMOVED"],
        "warnings": warnings,
    }

    comp = ProfilingComparison(
        baseline_snapshot_id=baseline.id,
        comparison_snapshot_id=comparison.id,
        regression_threshold_pct=float(regression_threshold_pct),
        comparison_status="completed",
        result_summary=json.dumps(summary),
    )
    comp.results = rows_to_insert
    db.add(comp)
    db.commit()
    db.refresh(comp)
    return comp


def comparison_to_response(
    db: Session,
    comp: ProfilingComparison,
) -> ComparisonResponse:
    """Serialize a ProfilingComparison and its sorted results."""
    baseline = (
        db.query(ProfilingSnapshot)
        .filter(ProfilingSnapshot.id == comp.baseline_snapshot_id)
        .first()
    )
    comparison = (
        db.query(ProfilingSnapshot)
        .filter(ProfilingSnapshot.id == comp.comparison_snapshot_id)
        .first()
    )
    summary_dict = json.loads(comp.result_summary or "{}")
    mode = summary_dict.pop("comparison_mode", "cpu")
    base_ms_per_sample = (
        1000.0 / baseline.sampling_frequency
        if baseline and baseline.sampling_frequency > 0
        else 250.0
    )
    comp_ms_per_sample = (
        1000.0 / comparison.sampling_frequency
        if comparison and comparison.sampling_frequency > 0
        else 250.0
    )
    sorted_results = sorted(
        comp.results,
        key=lambda r: (
            CLASSIFICATION_ORDER.get(r.classification, 99),
            -abs(r.absolute_difference),
        ),
    )
    serialized_results = []
    for r in sorted_results:
        item = ComparisonResultItem.model_validate(r)
        item.baseline_est_ms = round(item.baseline_weight * base_ms_per_sample, 1)
        item.comparison_est_ms = round(item.comparison_weight * comp_ms_per_sample, 1)
        serialized_results.append(item)

    return ComparisonResponse(
        id=comp.id,
        baseline_snapshot_id=comp.baseline_snapshot_id,
        comparison_snapshot_id=comp.comparison_snapshot_id,
        baseline_commit_label=baseline.commit_label if baseline else f"Snapshot #{comp.baseline_snapshot_id}",
        comparison_commit_label=comparison.commit_label if comparison else f"Snapshot #{comp.comparison_snapshot_id}",
        regression_threshold_pct=comp.regression_threshold_pct,
        comparison_mode=mode,
        comparison_status=comp.comparison_status,
        summary=ComparisonSummary(**summary_dict),
        results=serialized_results,
        created_at=comp.created_at,
    )
