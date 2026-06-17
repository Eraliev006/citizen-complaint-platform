import logging
import secrets

import redis.asyncio as aioredis

from app.core.settings import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

_OTP_KEY_PREFIX = "otp"
_OTP_LENGTH = 6


def _otp_key(email: str) -> str:
    return f"{_OTP_KEY_PREFIX}:{email}"


def _generate_otp() -> str:
    """Return a cryptographically secure 6-digit numeric OTP."""
    return str(secrets.randbelow(10**_OTP_LENGTH)).zfill(_OTP_LENGTH)


class OtpService:
    def __init__(self, redis: aioredis.Redis) -> None:
        self._redis = redis

    async def send_otp(self, email: str) -> str:
        """
        Generate and store an OTP for *email* with TTL from settings.

        Returns the generated code so the caller (router) can hand it to
        BackgroundTasks for simulated delivery.  The router owns the task
        scheduling; this service owns generation and storage.
        """
        code = _generate_otp()
        await self._redis.set(
            _otp_key(email),
            code,
            ex=settings.otp_ttl_seconds,
        )
        logger.info("OTP stored for %s (TTL=%ds)", email, settings.otp_ttl_seconds)
        return code

    async def verify_otp(self, email: str, code: str) -> bool:
        """
        Compare *code* against the stored value for *email*.

        Deletes the Redis key on a successful match so the code cannot be
        reused.  Returns True on success, False on mismatch or absence.
        """
        stored = await self._redis.get(_otp_key(email))
        if stored is None:
            logger.info("OTP verification failed for %s: key not found", email)
            return False
        if not secrets.compare_digest(stored, code):
            logger.info("OTP verification failed for %s: wrong code", email)
            return False
        await self._redis.delete(_otp_key(email))
        logger.info("OTP verified and removed for %s", email)
        return True


# ---------------------------------------------------------------------------
# Background task helper (no real email — simulated with logging)
# ---------------------------------------------------------------------------

def simulate_send_email(email: str, code: str) -> None:
    """
    Simulate email delivery by writing the OTP to the application log.

    Replace this function body with a real SMTP/SES call in production.
    """
    logger.info("[SIMULATED EMAIL] To: %s | OTP code: %s", email, code)
