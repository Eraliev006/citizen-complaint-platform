from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    project_name: str = "college-auth-service"
    environment: str = "local"
    log_level: str = "INFO"
    database_url: str = "postgresql+asyncpg://auth_user:auth_password@auth-db:5432/auth_db"
    redis_url: str = "redis://redis:6379/0"

    # No default — service will fail at startup if this is not set.
    jwt_secret_key: str
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 7
    otp_ttl_seconds: int = 120


@lru_cache
def get_settings() -> Settings:
    return Settings()
