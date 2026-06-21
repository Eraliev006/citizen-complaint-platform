import uuid
from pathlib import Path

from fastapi import UploadFile
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.settings import get_settings
from app.models.complaint import Complaint
from app.schemas.complaint import ComplaintCreate, ComplaintResponse

settings = get_settings()


class ComplaintService:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def create_complaint(
        self, user_id: uuid.UUID, data: ComplaintCreate
    ) -> ComplaintResponse:
        complaint = Complaint(
            user_id=user_id,
            title=data.title,
            description=data.description,
            priority=data.priority,
        )
        self._session.add(complaint)
        await self._session.commit()
        await self._session.refresh(complaint)
        return ComplaintResponse.model_validate(complaint)

    async def list_complaints(
        self, user_id: uuid.UUID, offset: int, limit: int
    ) -> list[ComplaintResponse]:
        result = await self._session.scalars(
            select(Complaint)
            .where(Complaint.user_id == user_id)
            .order_by(Complaint.created_at.desc())
            .offset(offset)
            .limit(limit)
        )
        return [ComplaintResponse.model_validate(c) for c in result.all()]

    async def get_complaint(
        self, user_id: uuid.UUID, complaint_id: uuid.UUID
    ) -> ComplaintResponse:
        complaint = await self._session.scalar(
            select(Complaint).where(Complaint.id == complaint_id)
        )
        if complaint is None or complaint.user_id != user_id:
            raise ValueError("Complaint not found")
        return ComplaintResponse.model_validate(complaint)

    async def add_attachments(
        self,
        user_id: uuid.UUID,
        complaint_id: uuid.UUID,
        files: list[UploadFile],
    ) -> list:
        from app.models.attachment import Attachment
        from app.schemas.attachment import AttachmentResponse

        # Verify complaint belongs to this user
        complaint = await self._session.scalar(
            select(Complaint).where(Complaint.id == complaint_id)
        )
        if complaint is None or complaint.user_id != user_id:
            raise ValueError("Complaint not found")

        # Count existing attachments
        from sqlalchemy import func as sqlfunc

        existing_count_result = await self._session.scalar(
            select(sqlfunc.count()).select_from(Attachment).where(
                Attachment.complaint_id == complaint_id
            )
        )
        existing_count = existing_count_result or 0
        if existing_count + len(files) > 5:
            raise ValueError(
                f"Cannot add {len(files)} file(s): max 5 attachments per complaint "
                f"({existing_count} already uploaded)"
            )

        # Ensure upload directory exists
        upload_dir = Path(settings.upload_dir) / str(complaint_id)
        upload_dir.mkdir(parents=True, exist_ok=True)

        saved: list[AttachmentResponse] = []
        for upload in files:
            filename = upload.filename or "file"
            file_path = upload_dir / filename
            content = await upload.read()
            file_path.write_bytes(content)

            attachment = Attachment(
                complaint_id=complaint_id,
                filename=filename,
                content_type=upload.content_type or "application/octet-stream",
                file_path=str(file_path),
            )
            self._session.add(attachment)
            await self._session.flush()  # get ID before commit
            saved.append(AttachmentResponse.model_validate(attachment))

        await self._session.commit()
        return saved
