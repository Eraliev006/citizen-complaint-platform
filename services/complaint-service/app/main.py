from fastapi import FastAPI

from app.api.v1.complaints import router as complaints_router
from app.core.settings import get_settings

settings = get_settings()

app = FastAPI(
    title=settings.project_name,
    version="0.1.0",
)

app.include_router(complaints_router)


@app.get("/health", tags=["system"])
async def health_check() -> dict[str, str]:
    return {
        "service": "complaint-service",
        "status": "ok",
        "environment": settings.environment,
    }
