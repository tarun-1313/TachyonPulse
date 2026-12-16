"""URL validation and NAT64-aware SSRF protection helpers for TachyonPulse."""

import ipaddress
import socket
from typing import List
from urllib.parse import urlparse

ALLOWED_TARGET_TYPES = {"public", "localhost", "local_network"}
LOCALHOST_NAMES = {"localhost", "127.0.0.1"}

# RFC 6052 well-known NAT64 prefix and RFC 8215 local-use NAT64 prefix
NAT64_WELL_KNOWN_NETWORK = ipaddress.IPv6Network("64:ff9b::/96")
NAT64_LOCAL_USE_NETWORK = ipaddress.IPv6Network("64:ff9b:1::/48")
CGNAT_IPV4_NETWORK = ipaddress.IPv4Network("100.64.0.0/10")


class SSRFBlockedError(ValueError):
    """Raised when a target URL or resolved IP violates SSRF security policy."""


class DNSResolutionError(ValueError):
    """Raised when DNS resolution fails for a target hostname."""


def extract_nat64_ipv4(ip_v6: ipaddress.IPv6Address) -> ipaddress.IPv4Address:
    """Extract the embedded IPv4 address from a 64:ff9b::/96 NAT64 IPv6 address."""
    return ipaddress.IPv4Address(int(ip_v6) & 0xFFFFFFFF)


def _is_forbidden_ipv4(ip_v4: ipaddress.IPv4Address) -> bool:
    """Return True if an IPv4 address is internal, loopback, link-local, or reserved."""
    return (
        ip_v4.is_private
        or ip_v4.is_loopback
        or ip_v4.is_link_local
        or ip_v4.is_multicast
        or ip_v4.is_reserved
        or ip_v4.is_unspecified
        or (ip_v4 in CGNAT_IPV4_NETWORK)
    )


def is_forbidden_public_ip(ip_obj: ipaddress._BaseAddress) -> bool:
    """
    Return True if an IPv4 or IPv6 address is prohibited for public monitoring.

    Handles:
    - Standard IPv4 private/loopback/link-local/reserved/multicast/CGNAT
    - IPv4-mapped IPv6 addresses (::ffff:0:0/96)
    - Well-known NAT64 addresses (64:ff9b::/96) by validating the embedded IPv4
    - Local-use NAT64 prefix (64:ff9b:1::/48) -> always blocked
    - 6to4 / Teredo embedded IPv4 addresses
    - Standard IPv6 private/loopback/link-local/reserved/multicast/site-local
    """
    if isinstance(ip_obj, ipaddress.IPv4Address):
        return _is_forbidden_ipv4(ip_obj)

    if isinstance(ip_obj, ipaddress.IPv6Address):
        if ip_obj.ipv4_mapped is not None:
            return _is_forbidden_ipv4(ip_obj.ipv4_mapped)

        if ip_obj in NAT64_WELL_KNOWN_NETWORK:
            embedded_v4 = extract_nat64_ipv4(ip_obj)
            return _is_forbidden_ipv4(embedded_v4)

        if ip_obj in NAT64_LOCAL_USE_NETWORK:
            return True

        if ip_obj.sixtofour is not None and _is_forbidden_ipv4(ip_obj.sixtofour):
            return True

        if ip_obj.teredo is not None:
            _client, server = ip_obj.teredo
            if _is_forbidden_ipv4(server):
                return True

        return (
            ip_obj.is_private
            or ip_obj.is_loopback
            or ip_obj.is_link_local
            or ip_obj.is_multicast
            or ip_obj.is_reserved
            or ip_obj.is_unspecified
            or ip_obj.is_site_local
        )

    return True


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
        if (
            hostname in LOCALHOST_NAMES
            or hostname in {"0.0.0.0", "::1"}
            or hostname.endswith(".local")
        ):
            raise SSRFBlockedError(
                "SSRF protection: Public Website targets cannot use localhost or .local addresses."
            )
        try:
            ip_obj = ipaddress.ip_address(hostname)
            if is_forbidden_public_ip(ip_obj):
                raise SSRFBlockedError(
                    "SSRF protection: Public Website targets cannot target private or internal IPs."
                )
        except ValueError as exc:
            if isinstance(exc, SSRFBlockedError):
                raise
            if "." not in hostname:
                raise ValueError(
                    "Enter a valid public domain name (e.g., https://example.com)."
                )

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


def resolve_and_validate_public_ips(url: str) -> List[str]:
    """
    Resolve all A/AAAA records for a public URL, validate every IP against
    SSRF policy (including NAT64 embedded IPv4 checks), and return safe IPs.
    """
    parsed = urlparse(url)
    hostname = parsed.hostname
    if not hostname:
        raise SSRFBlockedError("Missing hostname in URL.")

    # Literal IP check
    try:
        ip_obj = ipaddress.ip_address(hostname)
        if is_forbidden_public_ip(ip_obj):
            raise SSRFBlockedError(
                f"SSRF protection blocked restricted IP: {hostname}"
            )
        return [str(ip_obj)]
    except ValueError as exc:
        if isinstance(exc, SSRFBlockedError):
            raise

    port = parsed.port or (443 if parsed.scheme == "https" else 80)
    try:
        addr_info = socket.getaddrinfo(hostname, port, type=socket.SOCK_STREAM)
    except socket.gaierror as exc:
        raise DNSResolutionError(
            f"DNS resolution failed for {hostname}: {exc}"
        ) from exc

    validated_ips: List[str] = []
    for _family, _type, _proto, _canonname, sockaddr in addr_info:
        ip_str = sockaddr[0]
        # Strip IPv6 scope ID if present (e.g. fe80::1%eth0)
        clean_ip = ip_str.split("%")[0]
        ip_obj = ipaddress.ip_address(clean_ip)
        if is_forbidden_public_ip(ip_obj):
            raise SSRFBlockedError(
                f"SSRF protection blocked {hostname} resolving to restricted IP {clean_ip}."
            )
        if clean_ip not in validated_ips:
            validated_ips.append(clean_ip)

    if not validated_ips:
        raise DNSResolutionError(f"No IP addresses returned by DNS for {hostname}.")

    return validated_ips


def assert_public_hostname_safe(url: str) -> None:
    """Validate that a public URL resolves only to SSRF-safe IP addresses."""
    resolve_and_validate_public_ips(url)
