import logging

from fastapi import FastAPI

from app.api.v1.auth import router as auth_router
from app.api.v1.departments import router as departments_router
from app.api.v1.otp import router as otp_router
from app.core.settings import get_settings

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)

settings = get_settings()

app = FastAPI(
    title=settings.project_name,
    version="0.1.0",
)

app.include_router(auth_router, prefix="/api/v1")
app.include_router(otp_router, prefix="/api/v1")
app.include_router(departments_router, prefix="/api/v1")


@app.get("/health", tags=["system"])
async def health_check() -> dict[str, str]:
    return {
        "service": "auth-service",
        "status": "ok",
        "environment": settings.environment,
    }
