import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.complaint_history import ComplaintHistory
from app.models.enums import ComplaintStatus


class ComplaintHistoryRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def record(
        self,
        complaint_id: uuid.UUID,
        old_status: ComplaintStatus,
        new_status: ComplaintStatus,
        changed_by: uuid.UUID | None = None,
    ) -> ComplaintHistory:
        entry = ComplaintHistory(
            complaint_id=complaint_id,
            old_status=old_status,
            new_status=new_status,
            changed_by=changed_by,
        )
        self._session.add(entry)
        await self._session.flush()
        return entry

    async def list_by_complaint(
        self,
        complaint_id: uuid.UUID,
        limit: int = 50,
        offset: int = 0,
    ) -> list[ComplaintHistory]:
        result = await self._session.scalars(
            select(ComplaintHistory)
            .where(ComplaintHistory.complaint_id == complaint_id)
            .order_by(ComplaintHistory.created_at.desc())
            .limit(limit)
            .offset(offset)
        )
        return list(result.all())
