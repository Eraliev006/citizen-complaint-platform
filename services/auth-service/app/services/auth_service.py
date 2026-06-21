from pwdlib import PasswordHash
from pwdlib.hashers.argon2 import Argon2Hasher
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security.jwt import create_access_token, create_refresh_token
from app.models.enums import UserStatus
from app.models.user import User
from app.schemas.auth import TokenResponse, UserResponse

_password_hash = PasswordHash([Argon2Hasher()])


class AuthService:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def register_user(self, email: str, password: str) -> UserResponse:
        existing = await self._session.scalar(select(User).where(User.email == email))
        if existing:
            raise ValueError("Email already registered")

        user = User(
            email=email,
            password_hash=_password_hash.hash(password),
        )
        self._session.add(user)
        await self._session.commit()
        await self._session.refresh(user)

        return UserResponse(
            id=user.id,
            email=user.email,
            role=user.role,
            status=user.status,
            created_at=user.created_at,
        )

    async def login_user(self, email: str, password: str) -> TokenResponse:
        user = await self._session.scalar(select(User).where(User.email == email))
        if user is None or not _password_hash.verify(password, user.password_hash):
            raise ValueError("Invalid credentials")

        if user.status == UserStatus.pending_activation:
            raise ValueError("Email not verified. Please complete OTP verification before logging in.")
        if user.status == UserStatus.blocked:
            raise ValueError("Account is blocked.")

        return TokenResponse(
            access_token=create_access_token(user.id, user.email, user.role.value),
            refresh_token=create_refresh_token(user.id),
        )

    async def activate_user(self, email: str) -> None:
        user = await self._session.scalar(select(User).where(User.email == email))
        if user is None:
            raise ValueError("User not found")
        user.status = UserStatus.active
        await self._session.commit()
