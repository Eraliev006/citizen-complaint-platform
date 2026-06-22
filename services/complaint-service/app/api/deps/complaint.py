from typing import Annotated

from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.unit_of_work import UnitOfWork
from app.db.session import get_db_session
from app.services.complaint_service import ComplaintService


def get_complaint_service(
    session: Annotated[AsyncSession, Depends(get_db_session)],
) -> ComplaintService:
    return ComplaintService(UnitOfWork(session))
