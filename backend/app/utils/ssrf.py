"""URL validation and SSRF protection helpers for TachyonPulse."""

import ipaddress
import socket
from urllib.parse import urlparse

ALLOWED_TARGET_TYPES = {"public", "localhost", "local_network"}
LOCALHOST_NAMES = {"localhost", "127.0.0.1"}


def _is_forbidden_public_ip(ip_obj: ipaddress._BaseAddress) -> bool:
    """Return True if an IP address is private, loopback, link-local, or reserved."""
    return (
        ip_obj.is_private
        or ip_obj.is_loopback
        or ip_obj.is_link_local
        or ip_obj.is_multicast
        or ip_obj.is_reserved
        or ip_obj.is_unspecified
    )


def validate_target_url(url: str, target_type: str) -> str:
    """Validate URL format and enforce target-type security rules."""
    if target_type not in ALLOWED_TARGET_TYPES:
        raise ValueError(
            f"Unsupported target_type '{target_type}'. "
            f"Allowed values: {sorted(ALLOWED_TARGET_TYPES)}"
        )

    cleaned = url.strip()
    parsed = urlparse(cleaned)

    if parsed.scheme not in {"http", "https"}:
        raise ValueError("URL must start with http:// or https://.")
    if not parsed.hostname:
        raise ValueError("URL must include a valid hostname.")

    hostname = parsed.hostname.lower()

    if target_type == "public":
        if hostname in LOCALHOST_NAMES or hostname in {"0.0.0.0", "::1"} or hostname.endswith(".local"):
            raise ValueError(
                "SSRF protection: Public Website targets cannot use localhost or .local addresses."
            )
        try:
            ip_obj = ipaddress.ip_address(hostname)
            if _is_forbidden_public_ip(ip_obj):
                raise ValueError(
                    "SSRF protection: Public Website targets cannot target private or internal IPs."
                )
        except ValueError as exc:
            # Not an IP literal; ensure it's a domain with a dot (unless raised by _is_forbidden_public_ip)
            if "SSRF protection" in str(exc):
                raise
            if "." not in hostname:
                raise ValueError("Enter a valid public domain name (e.g., https://example.com).")

    elif target_type == "localhost":
        if hostname not in LOCALHOST_NAMES:
            raise ValueError(
                "Localhost targets must use 'localhost' or '127.0.0.1'."
            )

    elif target_type == "local_network":
        is_dot_local = hostname.endswith(".local")
        is_private_ip = False
        try:
            ip_obj = ipaddress.ip_address(hostname)
            is_private_ip = ip_obj.is_private and not ip_obj.is_loopback
        except ValueError:
            is_private_ip = False

        if not is_private_ip and not is_dot_local:
            raise ValueError(
                "Local Network targets must use a private IPv4 address (e.g., 192.168.x.x) or .local hostname."
            )

    return cleaned


def assert_public_hostname_safe(url: str) -> None:
    """Resolve DNS for a public URL and verify no resolved IP is internal/private."""
    parsed = urlparse(url)
    hostname = parsed.hostname
    if not hostname:
        raise ValueError("Missing hostname in URL.")

    # First check literal IP
    try:
        ip_obj = ipaddress.ip_address(hostname)
        if _is_forbidden_public_ip(ip_obj):
            raise ValueError(f"SSRF protection blocked private/internal IP: {hostname}")
        return
    except ValueError as exc:
        if "SSRF protection" in str(exc):
            raise

    port = parsed.port or (443 if parsed.scheme == "https" else 80)
    try:
        addr_info = socket.getaddrinfo(hostname, port, type=socket.SOCK_STREAM)
    except socket.gaierror as exc:
        raise ValueError(f"DNS resolution failed for {hostname}: {exc}") from exc

    for _family, _type, _proto, _canonname, sockaddr in addr_info:
        ip_str = sockaddr[0]
        ip_obj = ipaddress.ip_address(ip_str)
        if _is_forbidden_public_ip(ip_obj):
            raise ValueError(
                f"SSRF protection blocked {hostname} resolving to restricted IP {ip_str}."
            )
