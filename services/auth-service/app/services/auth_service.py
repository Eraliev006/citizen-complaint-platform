from pwdlib import PasswordHash
from pwdlib.hashers.argon2 import Argon2Hasher

from app.core.security.jwt import create_access_token, create_refresh_token
from app.core.unit_of_work import UnitOfWork
from app.models.enums import UserStatus
from app.schemas.auth import TokenResponse, UserResponse

_password_hash = PasswordHash([Argon2Hasher()])


class AuthService:
    def __init__(self, uow: UnitOfWork) -> None:
        self._uow = uow

    async def register_user(self, email: str, password: str) -> UserResponse:
        existing = await self._uow.users.get_by_email(email)
        if existing:
            raise ValueError("Email already registered")

        user = await self._uow.users.create(
            email=email,
            password_hash=_password_hash.hash(password),
        )
        await self._uow.commit()

        return UserResponse(
            id=user.id,
            email=user.email,
            role=user.role,
            status=user.status,
            created_at=user.created_at,
        )

    async def login_user(self, email: str, password: str) -> TokenResponse:
        user = await self._uow.users.get_by_email(email)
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
        user = await self._uow.users.get_by_email(email)
        if user is None:
            raise ValueError("User not found")
        await self._uow.users.activate(user)
        await self._uow.commit()
