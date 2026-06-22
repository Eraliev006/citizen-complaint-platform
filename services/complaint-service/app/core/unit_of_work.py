from sqlalchemy.ext.asyncio import AsyncSession

from app.repositories.complaint_repository import ComplaintRepository
from app.repositories.complaint_history_repository import ComplaintHistoryRepository


class UnitOfWork:
    def __init__(self, session: AsyncSession) -> None:
        self.session = session
        self.complaints = ComplaintRepository(session)
        self.histories = ComplaintHistoryRepository(session)

    async def commit(self) -> None:
        await self.session.commit()

    async def rollback(self) -> None:
        await self.session.rollback()
