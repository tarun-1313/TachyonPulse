"""Service for converting normalized stack samples into folded stacks and d3-flame-graph trees."""

from collections import Counter
from pathlib import Path
from typing import Any, Dict, List

from app.models.profiling import StackSample

PROFILES_DIR = Path(__file__).resolve().parents[2] / "profiles"


def format_call_stack_string(
    stack_type: str,
    frames: List[Dict[str, Any]],
    thread_name: str = "",
    task_name: str = "",
) -> str:
    """
    Build a semicolon-delimited folded stack string preserving hierarchy
    and clearly distinguishing OS thread frames from async coroutine await chains.
    """
    if stack_type.startswith("async"):
        prefix = f"[async] {task_name or 'Task'}"
        parts = [prefix]
        for frm in frames:
            fn = frm.get("function_name", "unknown")
            ln = frm.get("line_number", 0)
            parts.append(f"{fn}:{ln}" if ln else fn)
        return ";".join(parts)

    prefix = f"[thread] {thread_name or 'Thread'}"
    parts = [prefix]
    for frm in frames:
        fn = frm.get("function_name", "unknown")
        ln = frm.get("line_number", 0)
        parts.append(f"{fn}:{ln}" if ln else fn)
    return ";".join(parts)


def build_folded_text_from_samples(samples: List[StackSample]) -> str:
    """Aggregate normalized StackSample rows into sorted folded-stack lines."""
    if not samples:
        return ""

    counts = Counter(sample.call_stack for sample in samples if sample.call_stack)
    lines = [f"{stack} {weight}" for stack, weight in sorted(counts.items())]
    return "\n".join(lines)


def write_folded_profile_file(session_id: int, folded_text: str) -> str:
    """Persist folded stack text to backend/profiles/session_<id>.folded."""
    PROFILES_DIR.mkdir(parents=True, exist_ok=True)
    target_path = PROFILES_DIR / f"session_{session_id}.folded"
    target_path.write_text(folded_text, encoding="utf-8")
    return str(target_path)


def parse_folded_text(folded_text: str) -> List[tuple]:
    """
    Parse and validate folded stack text lines (`frame1;frame2 <count>`).

    Raises ValueError on malformed lines or non-positive weights.
    """
    entries: List[tuple] = []
    for raw_line in folded_text.splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#"):
            continue
        if " " not in line:
            raise ValueError(
                f"Invalid folded stack line (missing sample count): '{line}'"
            )
        stack_str, count_str = line.rsplit(" ", 1)
        try:
            weight = int(count_str)
        except ValueError as exc:
            raise ValueError(
                f"Invalid sample weight '{count_str}' in line: '{line}'"
            ) from exc
        if weight <= 0:
            raise ValueError(
                f"Sample weight must be positive in line: '{line}'"
            )
        frames = [f.strip() for f in stack_str.split(";") if f.strip()]
        if not frames:
            raise ValueError(f"Empty stack hierarchy in line: '{line}'")
        entries.append((frames, weight))
    return entries


def folded_text_to_flame_tree(folded_text: str) -> Dict[str, Any]:
    """Convert folded stack text into a hierarchical d3-flame-graph JSON tree."""
    entries = parse_folded_text(folded_text)
    root: Dict[str, Any] = {"name": "root", "value": 0, "children": []}

    for frames, weight in entries:
        root["value"] += weight
        current = root
        for frame_name in frames:
            children = current["children"]
            match = next((c for c in children if c["name"] == frame_name), None)
            if match is None:
                stack_type = (
                    "async"
                    if frame_name.startswith("[async]")
                    else "thread"
                    if frame_name.startswith("[thread]")
                    else "frame"
                )
                match = {
                    "name": frame_name,
                    "value": 0,
                    "stackType": stack_type,
                    "children": [],
                }
                children.append(match)
            match["value"] += weight
            current = match

    return root
