"""
Unit tests for OtpService.

A fake Redis client replaces the real one so no infrastructure is required.
"""
import pytest

from app.services.otp_service import OtpService, _generate_otp, _otp_key


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

class FakeRedis:
    """Minimal in-memory stand-in for redis.asyncio.Redis."""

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
    # Run enough iterations to be confident zero-padding is applied.
    codes = {_generate_otp() for _ in range(200)}
    for code in codes:
        assert len(code) == 6, f"Code {code!r} has wrong length"


# ---------------------------------------------------------------------------
# OtpService.send_otp
# ---------------------------------------------------------------------------

@pytest.mark.asyncio
async def test_send_otp_stores_key() -> None:
    fake = FakeRedis()
    service = OtpService(fake)

    code = await service.send_otp("user@example.com")

    stored = await fake.get(_otp_key("user@example.com"))
    assert stored == code


@pytest.mark.asyncio
async def test_send_otp_sets_ttl() -> None:
    fake = FakeRedis()
    service = OtpService(fake)

    await service.send_otp("user@example.com")

    assert fake._ttls[_otp_key("user@example.com")] == 120


@pytest.mark.asyncio
async def test_send_otp_overwrites_previous_code() -> None:
    fake = FakeRedis()
    service = OtpService(fake)

    first = await service.send_otp("user@example.com")
    second = await service.send_otp("user@example.com")

    stored = await fake.get(_otp_key("user@example.com"))
    assert stored == second
    # Both codes are valid 6-digit strings; they may or may not be equal by chance.
    assert len(first) == 6
    assert len(second) == 6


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
async def test_verify_otp_wrong_code_returns_false() -> None:
    fake = FakeRedis()
    service = OtpService(fake)

    await service.send_otp("user@example.com")
    result = await service.verify_otp("user@example.com", "000000")

    assert result is False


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

    # Second use of the same code must fail because the key was deleted.
    result = await service.verify_otp("user@example.com", code)
    assert result is False
