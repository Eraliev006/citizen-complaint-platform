"""
Unit tests for OtpService.

A fake Redis client replaces the real one so no infrastructure is required.
The OTP is now stored as a SHA-256 hash, so tests verify behavior (send/verify)
rather than the raw stored value.
"""
import pytest

from app.services.otp_service import (
    OtpService,
    _generate_otp,
    _hash_otp,
    _otp_key,
    _attempts_key,
    _cooldown_key,
    _MAX_ATTEMPTS,
)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

class FakeRedis:
    """Minimal in-memory stand-in for redis.asyncio.Redis with pipeline support."""

    def __init__(self) -> None:
        self._store: dict[str, str] = {}
        self._ttls: dict[str, int] = {}

    async def set(self, key: str, value: str, ex: int | None = None) -> None:
        self._store[key] = value
        if ex is not None:
            self._ttls[key] = ex

    async def get(self, key: str) -> str | None:
        return self._store.get(key)

    async def delete(self, key: str) -> None:
        self._store.pop(key, None)
        self._ttls.pop(key, None)

    async def incr(self, key: str) -> int:
        current = int(self._store.get(key, "0"))
        current += 1
        self._store[key] = str(current)
        return current

    async def expire(self, key: str, seconds: int) -> None:
        self._ttls[key] = seconds

    def pipeline(self) -> "_FakePipeline":
        return _FakePipeline(self)


class _FakePipeline:
    """Execute queued commands sequentially against FakeRedis."""

    def __init__(self, redis: FakeRedis) -> None:
        self._redis = redis
        self._queue: list = []

    def set(self, key: str, value: str, ex: int | None = None) -> "_FakePipeline":
        self._queue.append(("set", key, value, ex))
        return self

    def delete(self, key: str) -> "_FakePipeline":
        self._queue.append(("delete", key))
        return self

    async def execute(self) -> list:
        results = []
        for cmd in self._queue:
            if cmd[0] == "set":
                await self._redis.set(cmd[1], cmd[2], ex=cmd[3])
                results.append(True)
            elif cmd[0] == "delete":
                await self._redis.delete(cmd[1])
                results.append(True)
        return results


# ---------------------------------------------------------------------------
# _generate_otp
# ---------------------------------------------------------------------------

def test_generate_otp_length() -> None:
    code = _generate_otp()
    assert len(code) == 6


def test_generate_otp_is_numeric() -> None:
    code = _generate_otp()
    assert code.isdigit()


def test_generate_otp_zero_padded() -> None:
    codes = {_generate_otp() for _ in range(200)}
    for code in codes:
        assert len(code) == 6, f"Code {code!r} has wrong length"


# ---------------------------------------------------------------------------
# _hash_otp
# ---------------------------------------------------------------------------

def test_hash_otp_is_deterministic() -> None:
    assert _hash_otp("123456") == _hash_otp("123456")


def test_hash_otp_differs_for_different_codes() -> None:
    assert _hash_otp("123456") != _hash_otp("654321")


# ---------------------------------------------------------------------------
# OtpService.send_otp
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_send_otp_stores_hash_not_plain_code() -> None:
    fake = FakeRedis()
    service = OtpService(fake)

    code = await service.send_otp("user@example.com")

    stored = await fake.get(_otp_key("user@example.com"))
    assert stored != code  # plain code must NOT be stored
    assert stored == _hash_otp(code)  # hash must be stored


@pytest.mark.asyncio
async def test_send_otp_sets_ttl() -> None:
    fake = FakeRedis()
    service = OtpService(fake)

    await service.send_otp("user@example.com")

    assert fake._ttls[_otp_key("user@example.com")] == 120


@pytest.mark.asyncio
async def test_send_otp_sets_cooldown() -> None:
    fake = FakeRedis()
    service = OtpService(fake)

    await service.send_otp("user@example.com")

    assert await fake.get(_cooldown_key("user@example.com")) == "1"


@pytest.mark.asyncio
async def test_send_otp_clears_attempt_counter() -> None:
    fake = FakeRedis()
    service = OtpService(fake)

    # Simulate prior failed attempts.
    await fake.set(_attempts_key("user@example.com"), "3")
    await service.send_otp("user@example.com")

    assert await fake.get(_attempts_key("user@example.com")) is None


@pytest.mark.asyncio
async def test_send_otp_raises_during_cooldown() -> None:
    fake = FakeRedis()
    service = OtpService(fake)

    await service.send_otp("user@example.com")

    with pytest.raises(ValueError, match="Please wait"):
        await service.send_otp("user@example.com")


# ---------------------------------------------------------------------------
# OtpService.verify_otp
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_verify_otp_correct_code_returns_true() -> None:
    fake = FakeRedis()
    service = OtpService(fake)

    code = await service.send_otp("user@example.com")
    result = await service.verify_otp("user@example.com", code)

    assert result is True


@pytest.mark.asyncio
async def test_verify_otp_removes_key_on_success() -> None:
    fake = FakeRedis()
    service = OtpService(fake)

    code = await service.send_otp("user@example.com")
    await service.verify_otp("user@example.com", code)

    assert await fake.get(_otp_key("user@example.com")) is None


@pytest.mark.asyncio
async def test_verify_otp_removes_attempts_on_success() -> None:
    fake = FakeRedis()
    service = OtpService(fake)

    code = await service.send_otp("user@example.com")
    await service.verify_otp("user@example.com", code)

    assert await fake.get(_attempts_key("user@example.com")) is None


@pytest.mark.asyncio
async def test_verify_otp_wrong_code_returns_false() -> None:
    fake = FakeRedis()
    service = OtpService(fake)

    await service.send_otp("user@example.com")
    result = await service.verify_otp("user@example.com", "000000")

    assert result is False


@pytest.mark.asyncio
async def test_verify_otp_wrong_code_increments_attempts() -> None:
    fake = FakeRedis()
    service = OtpService(fake)

    await service.send_otp("user@example.com")
    await service.verify_otp("user@example.com", "000000")

    stored = await fake.get(_attempts_key("user@example.com"))
    assert stored == "1"


@pytest.mark.asyncio
async def test_verify_otp_missing_key_returns_false() -> None:
    fake = FakeRedis()
    service = OtpService(fake)

    result = await service.verify_otp("nobody@example.com", "123456")

    assert result is False


@pytest.mark.asyncio
async def test_verify_otp_code_not_reusable() -> None:
    fake = FakeRedis()
    service = OtpService(fake)

    code = await service.send_otp("user@example.com")
    await service.verify_otp("user@example.com", code)

    result = await service.verify_otp("user@example.com", code)
    assert result is False


@pytest.mark.asyncio
async def test_verify_otp_raises_after_max_attempts() -> None:
    fake = FakeRedis()
    service = OtpService(fake)

    await service.send_otp("user@example.com")

    # Exhaust attempts with wrong codes.
    for _ in range(_MAX_ATTEMPTS):
        await service.verify_otp("user@example.com", "000000")

    with pytest.raises(ValueError, match="Too many"):
        await service.verify_otp("user@example.com", "000000")
