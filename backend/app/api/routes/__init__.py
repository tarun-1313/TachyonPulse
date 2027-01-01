"""API v1 route aggregation."""

from fastapi import APIRouter, Depends

from app.api.routes.agents import router as agents_router
from app.api.routes.alerts import router as alerts_router
from app.api.routes.apm import router as apm_router
from app.api.routes.dashboard import router as dashboard_router
from app.api.routes.health import router as health_router
from app.api.routes.profiling import router as profiling_router
from app.api.routes.websites import router as websites_router
from app.core.firebase_auth import require_firebase_user_or_agent

_protected = [Depends(require_firebase_user_or_agent)]

api_router = APIRouter()
api_router.include_router(health_router, tags=["Health"])
api_router.include_router(websites_router, dependencies=_protected)
api_router.include_router(agents_router)
api_router.include_router(dashboard_router, dependencies=_protected)
api_router.include_router(alerts_router, dependencies=_protected)
api_router.include_router(profiling_router, dependencies=_protected)
api_router.include_router(apm_router, dependencies=_protected)
