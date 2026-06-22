from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    project_name: str = "college-gateway-service"
    environment: str = "local"
    log_level: str = "INFO"
    
    AUTH_PUBLIC_PATHS: list[str] = [
        '/api/v1/auth/login',
        '/api/v1/auth/register',
        '/api/v1/otp/send',
        '/api/v1/otp/verify',
        '/api/v1/auth/otp/send',
        '/api/v1/auth/otp/verify',
        '/health',
        '/docs',
        '/openapi.json',
        '/redoc'
    ]
    
    AUTH_SERVICE_URL: str
    COMPLAINT_SERVICE_URL: str
    JWT_SECRET_KEY: str
    JWT_ALGORITHM: str = "HS256"


@lru_cache
def get_settings() -> Settings:
    return Settings()
