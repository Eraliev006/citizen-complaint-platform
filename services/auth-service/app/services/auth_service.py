from pwdlib import PasswordHash
from pwdlib.hashers.argon2 import Argon2Hasher
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User
from app.schemas.auth import UserResponse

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
