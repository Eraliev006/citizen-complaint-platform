from contextlib import asynccontextmanager

from fastapi import FastAPI
import httpx

from app.core.settings import get_settings
from app.middleware.auth import AuthMiddleware
from app.api.v1.auth_proxy import router as auth_router
from app.api.v1.complaint_proxy import router as complaint_router
from app.api.v1.departments_proxy import router as departments_router
from app.api.v1.otp_proxy import router as otp_router


settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.http_client = httpx.AsyncClient(timeout=10.0)
    
    yield
    
    await app.state.http_client.aclose()


app = FastAPI(
    title=settings.project_name,
    version="0.1.0",
    lifespan=lifespan,
    swagger_ui_parameters={
        'persistAuthorization': True
    }
)

app.add_middleware(AuthMiddleware)

app.include_router(auth_router)
app.include_router(otp_router)
app.include_router(complaint_router)
app.include_router(departments_router)

@app.get("/health", tags=["system"])
async def health_check() -> dict[str, str]:
    return {
        "service": "gateway-service",
        "status": "ok",
        "environment": settings.environment,
    }
    
