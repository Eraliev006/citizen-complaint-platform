from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    project_name: str = "college-complaint-service"
    environment: str = "local"
    log_level: str = "INFO"
    database_url: str = (
        "postgresql+asyncpg://complaint_user:complaint_password@complaint-db:5432/"
        "complaint_db"
    )
    rabbitmq_url: str = "amqp://guest:guest@rabbitmq:5672/"
    minio_endpoint: str = "minio:9000"
    minio_access_key: str = "minioadmin"
    minio_secret_key: str = "minioadmin"
    minio_bucket_complaint_images: str = "complaint-images"
    minio_secure: bool = False
    upload_dir: str = "/tmp/complaint-attachments"


@lru_cache
def get_settings() -> Settings:
    return Settings()
