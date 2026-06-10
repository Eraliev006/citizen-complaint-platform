from fastapi import FastAPI

from app.core.settings import get_settings


settings = get_settings()

app = FastAPI(
    title=settings.project_name,
    version="0.1.0",
)


@app.get("/health", tags=["system"])
async def health_check() -> dict[str, str]:
    return {
        "service": "ai-service",
        "status": "ok",
        "environment": settings.environment,
        "provider": settings.ai_provider,
    }
