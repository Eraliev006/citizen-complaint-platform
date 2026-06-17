from collections.abc import AsyncGenerator

import redis.asyncio as aioredis

from app.core.settings import get_settings

settings = get_settings()

# Single connection pool shared for the process lifetime.
# decode_responses=True makes all values come back as str, which is what we
# need for simple OTP comparison.
_redis_pool = aioredis.ConnectionPool.from_url(
    settings.redis_url,
    decode_responses=True,
    max_connections=10,
)


async def get_redis() -> AsyncGenerator[aioredis.Redis, None]:
    """FastAPI dependency that yields a Redis client per request."""
    client = aioredis.Redis(connection_pool=_redis_pool)
    try:
        yield client
    finally:
        await client.aclose()
