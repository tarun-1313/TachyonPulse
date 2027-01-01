"""Server-side Firebase ID-token verification for protected FastAPI endpoints."""

import hmac
from typing import Any, Dict, Optional

from fastapi import Depends, Header, HTTPException, status

from app.core.config import get_settings

_firebase_app = None


def _get_firebase_admin_auth():
    """Lazily initialize firebase_admin if installed."""
    global _firebase_app
    try:
        import firebase_admin
        from firebase_admin import auth as fb_auth
    except ImportError:
        return None

    if not firebase_admin._apps:
        settings = get_settings()
        options = (
            {"projectId": settings.FIREBASE_PROJECT_ID}
            if settings.FIREBASE_PROJECT_ID
            else None
        )
        _firebase_app = firebase_admin.initialize_app(options=options)
    return fb_auth


def verify_firebase_id_token(id_token: str) -> Dict[str, Any]:
    """Verify a Firebase ID token using Firebase Admin SDK and return decoded claims."""
    fb_auth = _get_firebase_admin_auth()
    if fb_auth is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Firebase Admin SDK is not installed on the backend.",
        )
    try:
        return fb_auth.verify_id_token(id_token)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired Firebase authentication token.",
        ) from exc


def require_firebase_user_or_agent(
    authorization: Optional[str] = Header(default=None, alias="Authorization"),
    x_agent_token: Optional[str] = Header(default=None, alias="X-Agent-Token"),
) -> Optional[Dict[str, Any]]:
    """
    Enforce Firebase user authentication when FIREBASE_AUTH_REQUIRED=True.
    Authenticated agents using X-Agent-Token continue to work independently.
    """
    settings = get_settings()

    # Allow authenticated local agents via X-Agent-Token
    if x_agent_token and hmac.compare_digest(x_agent_token, settings.AGENT_API_KEY):
        return {"auth_type": "agent"}

    if not settings.FIREBASE_AUTH_REQUIRED:
        return None

    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing Authorization Bearer token.",
        )

    token = authorization.split(" ", 1)[1].strip()
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Empty Firebase ID token.",
        )
    return verify_firebase_id_token(token)
