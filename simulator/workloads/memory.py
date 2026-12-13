"""Controlled memory-retention workload and cleanup helpers."""

import gc
from typing import Dict, List

MAX_RETAINED_MB = 128
_retained_buffers: List[bytearray] = []


def get_retained_memory_mb() -> int:
    """Return total megabytes currently retained in the simulator buffer pool."""
    return sum(len(buf) for buf in _retained_buffers) // (1024 * 1024)


def run_memory_workload(size_mb: int, persist: bool = True) -> Dict[str, object]:
    """Allocate a bounded memory block and optionally retain it within safe limits."""
    current_mb = get_retained_memory_mb()
    if persist and (current_mb + size_mb) > MAX_RETAINED_MB:
        raise ValueError(
            f"Retaining {size_mb} MB would exceed the {MAX_RETAINED_MB} MB safety cap "
            f"(currently retaining {current_mb} MB)."
        )

    byte_count = size_mb * 1024 * 1024
    buffer = bytearray(byte_count)
    # Touch one byte per 4KB page so memory is committed by the OS.
    for offset in range(0, byte_count, 4096):
        buffer[offset] = 1

    if persist:
        _retained_buffers.append(buffer)
        released = False
    else:
        del buffer
        gc.collect()
        released = True

    return {
        "workload": "memory",
        "status": "completed",
        "allocated_mb": size_mb,
        "released": released,
        "retained_mb": get_retained_memory_mb(),
        "max_retained_mb": MAX_RETAINED_MB,
    }


def clear_retained_memory() -> Dict[str, object]:
    """Release all retained memory buffers and trigger garbage collection."""
    released_mb = get_retained_memory_mb()
    _retained_buffers.clear()
    gc.collect()
    return {
        "workload": "memory_clear",
        "status": "cleared",
        "released_mb": released_mb,
        "retained_mb": get_retained_memory_mb(),
    }
