"""
pytest configuration for auth-service unit tests.

Sets required environment variables so that pydantic-settings Settings()
can be instantiated without a real .env file.  These values are test-only
and are never used for real cryptographic operations in unit tests.
"""
import os

import pytest


def pytest_configure(config: pytest.Config) -> None:
    os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key-for-unit-tests-only")
    os.environ.setdefault("DATABASE_URL", "postgresql+asyncpg://x:x@localhost/x")
    os.environ.setdefault("REDIS_URL", "redis://localhost:6379/0")
