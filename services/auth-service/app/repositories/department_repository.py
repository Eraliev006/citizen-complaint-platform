import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.department import Department


class DepartmentRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def create(self, name: str, code: str) -> Department:
        dept = Department(name=name, code=code)
        self._session.add(dept)
        await self._session.flush()
        return dept

    async def get_by_id(self, dept_id: uuid.UUID) -> Department | None:
        return await self._session.scalar(
            select(Department).where(Department.id == dept_id)
        )

    async def get_by_code(self, code: str) -> Department | None:
        return await self._session.scalar(
            select(Department).where(Department.code == code)
        )

    async def list(self) -> list[Department]:
        result = await self._session.scalars(
            select(Department).order_by(Department.name)
        )
        return list(result.all())
