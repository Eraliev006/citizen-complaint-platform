import uuid

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.complaint import Complaint
from app.models.enums import ComplaintStatus


class ComplaintRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def create(self, complaint: Complaint) -> Complaint:
        self._session.add(complaint)
        await self._session.flush()
        return complaint

    async def get_by_id(self, complaint_id: uuid.UUID) -> Complaint | None:
        return await self._session.scalar(
            select(Complaint).where(Complaint.id == complaint_id)
        )

    async def list_by_user(
        self, user_id: uuid.UUID, offset: int, limit: int
    ) -> list[Complaint]:
        result = await self._session.scalars(
            select(Complaint)
            .where(Complaint.user_id == user_id)
            .order_by(Complaint.created_at.desc())
            .offset(offset)
            .limit(limit)
        )
        return list(result.all())

    async def list_by_department(
        self, department_code: str, offset: int, limit: int
    ) -> list[Complaint]:
        result = await self._session.scalars(
            select(Complaint)
            .where(Complaint.department_code == department_code)
            .order_by(Complaint.created_at.desc())
            .offset(offset)
            .limit(limit)
        )
        return list(result.all())

    async def list_all(self, offset: int, limit: int) -> list[Complaint]:
        result = await self._session.scalars(
            select(Complaint)
            .order_by(Complaint.created_at.desc())
            .offset(offset)
            .limit(limit)
        )
        return list(result.all())

    async def list_map_points(self) -> list[Complaint]:
        """Return all complaints that have coordinates, newest first."""
        result = await self._session.scalars(
            select(Complaint)
            .where(Complaint.lat.is_not(None), Complaint.lng.is_not(None))
            .order_by(Complaint.created_at.desc())
        )
        return list(result.all())

    async def count_by_status(
        self, department_code: str | None = None
    ) -> dict[str, int]:
        query = select(Complaint.status, func.count().label("cnt")).group_by(Complaint.status)
        if department_code is not None:
            query = query.where(Complaint.department_code == department_code)
        rows = await self._session.execute(query)

        # initialise all known statuses to 0 so callers always get a full dict
        counts: dict[str, int] = {s.value: 0 for s in ComplaintStatus}
        for status, cnt in rows:
            counts[status] = cnt
        return counts
