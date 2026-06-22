import hashlib
import logging
import secrets

import redis.asyncio as aioredis

from app.core.settings import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

_OTP_KEY_PREFIX = "otp"
_OTP_ATTEMPTS_PREFIX = "otp:attempts"
_OTP_COOLDOWN_PREFIX = "otp:cooldown"
_OTP_LENGTH = 6
_MAX_ATTEMPTS = 5
_COOLDOWN_SECONDS = 60


def _otp_key(email: str) -> str:
    return f"{_OTP_KEY_PREFIX}:{email}"


def _attempts_key(email: str) -> str:
    return f"{_OTP_ATTEMPTS_PREFIX}:{email}"


def _cooldown_key(email: str) -> str:
    return f"{_OTP_COOLDOWN_PREFIX}:{email}"


def _generate_otp() -> str:
    """Return a cryptographically secure 6-digit numeric OTP."""
    return str(secrets.randbelow(10**_OTP_LENGTH)).zfill(_OTP_LENGTH)


def _hash_otp(code: str) -> str:
    """Return SHA-256 hex digest of the OTP code."""
    return hashlib.sha256(code.encode()).hexdigest()


class OtpService:
    def __init__(self, redis: aioredis.Redis) -> None:
        self._redis = redis

    async def send_otp(self, email: str) -> str:
        """
        Generate and store a hashed OTP for *email* with TTL from settings.

        Enforces a cooldown: if a code was sent within the last _COOLDOWN_SECONDS
        seconds, raises ValueError so the caller can return 429.

        Returns the plain-text code so the caller can hand it to a background
        task for simulated delivery. The plain code is never written to Redis.
        """
        cooldown_key = _cooldown_key(email)
        if await self._redis.get(cooldown_key):
            raise ValueError("Please wait before requesting a new OTP code.")

        code = _generate_otp()
        hashed = _hash_otp(code)

        pipeline = self._redis.pipeline()
        pipeline.set(_otp_key(email), hashed, ex=settings.otp_ttl_seconds)
        pipeline.delete(_attempts_key(email))
        pipeline.set(cooldown_key, "1", ex=_COOLDOWN_SECONDS)
        await pipeline.execute()

        logger.info("OTP stored (hashed) for %s (TTL=%ds)", email, settings.otp_ttl_seconds)
        # The plain code is returned but never logged here.
        return code

    async def verify_otp(self, email: str, code: str) -> bool:
        """
        Verify *code* against the stored hash for *email*.

        Enforces a maximum attempt count. Returns True on success, False on
        mismatch or absence. Raises ValueError when attempts are exhausted.
        """
        attempts_key = _attempts_key(email)
        attempts_raw = await self._redis.get(attempts_key)
        attempts = int(attempts_raw) if attempts_raw else 0

        if attempts >= _MAX_ATTEMPTS:
            raise ValueError("Too many incorrect OTP attempts. Please request a new code.")

        stored_hash = await self._redis.get(_otp_key(email))
        if stored_hash is None:
            logger.info("OTP verification failed for %s: key not found", email)
            return False

        expected_hash = _hash_otp(code)
        if not secrets.compare_digest(stored_hash, expected_hash):
            await self._redis.incr(attempts_key)
            await self._redis.expire(attempts_key, settings.otp_ttl_seconds)
            logger.info("OTP verification failed for %s: wrong code (attempt %d)", email, attempts + 1)
            return False

        # Success — remove OTP and attempt counter; keep cooldown so resend is blocked
        pipeline = self._redis.pipeline()
        pipeline.delete(_otp_key(email))
        pipeline.delete(attempts_key)
        await pipeline.execute()

        logger.info("OTP verified and removed for %s", email)
        return True


# ---------------------------------------------------------------------------
# Background task helper (no real email — simulated with logging)
# ---------------------------------------------------------------------------

def simulate_send_email(email: str, code: str) -> None:
    """
    Simulate email delivery by writing the OTP to the application log.

    Replace this function body with a real SMTP/SES call in production.
    Note: the code is logged here intentionally for local development only.
    In production, remove this log line and send via SMTP/SES.
    """
    logger.info("[SIMULATED EMAIL] To: %s | OTP code: %s", email, code)
