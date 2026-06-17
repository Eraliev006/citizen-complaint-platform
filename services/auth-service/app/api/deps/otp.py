from typing import Annotated

import redis.asyncio as aioredis
from fastapi import Depends

from app.core.redis import get_redis
from app.services.otp_service import OtpService


def get_otp_service(redis: Annotated[aioredis.Redis, Depends(get_redis)]) -> OtpService:
    return OtpService(redis)
