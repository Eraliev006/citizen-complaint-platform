import asyncio
import re
import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import UploadFile
from sqlalchemy import func as sqlfunc, select

from app.core.settings import get_settings
from app.core.unit_of_work import UnitOfWork
from app.models.complaint import Complaint
from app.models.enums import ComplaintStatus
from app.schemas.complaint import ComplaintCreate, ComplaintMapPoint, ComplaintResponse
from app.schemas.complaint_history import ComplaintHistoryEntry

settings = get_settings()

ALLOWED_TRANSITIONS: dict[ComplaintStatus, set[ComplaintStatus]] = {
    ComplaintStatus.created: {ComplaintStatus.assigned, ComplaintStatus.rejected},
    ComplaintStatus.assigned: {ComplaintStatus.processing},
    ComplaintStatus.processing: {ComplaintStatus.resolved},
    ComplaintStatus.resolved: set(),
    ComplaintStatus.rejected: set(),
}

# Matches characters that are safe for file names (alphanumeric, dash, underscore, dot).
_SAFE_FILENAME_RE = re.compile(r"[^\w.\-]")


def _sanitize_filename(name: str) -> str:
    """
    Remove unsafe characters from a filename while preserving the extension.

    Example: "my file (1).PNG" → "my_file_1_.PNG"
    """
    stem = Path(name).stem
    suffix = Path(name).suffix  # includes the dot, e.g. ".png"
    safe_stem = _SAFE_FILENAME_RE.sub("_", stem)
    # Collapse consecutive underscores for readability.
    safe_stem = re.sub(r"_+", "_", safe_stem).strip("_") or "file"
    return safe_stem + suffix


class ComplaintService:
    def __init__(self, uow: UnitOfWork) -> None:
        self._uow = uow

    async def create_complaint(
        self, user_id: uuid.UUID, data: ComplaintCreate
    ) -> ComplaintResponse:
        complaint = Complaint(
            user_id=user_id,
            title=data.title,
            description=data.description,
            priority=data.priority,
            department_code=data.department_code,
            lat=data.lat,
            lng=data.lng,
        )
        await self._uow.complaints.create(complaint)
        await self._uow.commit()
        await self._uow.session.refresh(complaint)
        return ComplaintResponse.model_validate(complaint)

    async def list_complaints(
        self,
        user_id: uuid.UUID,
        role: str,
        department_code: str | None,
        offset: int,
        limit: int,
    ) -> list[ComplaintResponse]:
        if role == "admin":
            complaints = await self._uow.complaints.list_all(offset, limit)
        elif role == "operator":
            if not department_code:
                raise ValueError("Operator must have a department assigned")
            complaints = await self._uow.complaints.list_by_department(
                department_code, offset, limit
            )
        else:
            complaints = await self._uow.complaints.list_by_user(user_id, offset, limit)
        return [ComplaintResponse.model_validate(c) for c in complaints]

    async def get_complaint(
        self,
        user_id: uuid.UUID,
        complaint_id: uuid.UUID,
        role: str,
        department_code: str | None = None,
    ) -> ComplaintResponse:
        complaint = await self._uow.complaints.get_by_id(complaint_id)
        if complaint is None:
            raise ValueError("Complaint not found")

        if role == "operator":
            if not department_code or complaint.department_code != department_code:
                raise ValueError("Complaint not found")
        # admin and citizen can read any complaint by ID —
        # complaints are public records on this civic platform.
        # Citizens can only modify their own complaints (enforced elsewhere).

        return ComplaintResponse.model_validate(complaint)

    async def update_status(
        self,
        user_id: uuid.UUID,
        complaint_id: uuid.UUID,
        new_status: ComplaintStatus,
        role: str = "citizen",
    ) -> ComplaintResponse:
        complaint = await self._uow.complaints.get_by_id(complaint_id)
        if complaint is None:
            raise ValueError("Complaint not found")
        if role == "citizen" and complaint.user_id != user_id:
            raise ValueError("Complaint not found")

        allowed = ALLOWED_TRANSITIONS.get(complaint.status, set())
        if new_status not in allowed:
            raise LookupError(
                f"Transition from '{complaint.status.value}' to '{new_status.value}' is not allowed"
            )

        old_status = complaint.status
        complaint.status = new_status

        # Guard: only record history when status actually changes.
        if old_status != new_status:
            await self._uow.histories.record(
                complaint_id=complaint.id,
                old_status=old_status,
                new_status=new_status,
                changed_by=user_id,
            )

        await self._uow.commit()
        await self._uow.session.refresh(complaint)
        return ComplaintResponse.model_validate(complaint)

    async def assign_complaint(
        self,
        operator_id: uuid.UUID,
        complaint_id: uuid.UUID,
        role: str,
    ) -> ComplaintResponse:
        if role not in ("operator", "admin"):
            raise PermissionError("Only operators and admins can assign complaints")

        complaint = await self._uow.complaints.get_by_id(complaint_id)
        if complaint is None:
            raise ValueError("Complaint not found")

        old_status = complaint.status
        complaint.assigned_to = operator_id
        complaint.assigned_at = datetime.now(timezone.utc)
        if complaint.status == ComplaintStatus.created:
            complaint.status = ComplaintStatus.assigned

        # Guard: only record history when status actually changes.
        if old_status != complaint.status:
            await self._uow.histories.record(
                complaint_id=complaint.id,
                old_status=old_status,
                new_status=complaint.status,
                changed_by=operator_id,
            )

        await self._uow.commit()
        await self._uow.session.refresh(complaint)
        return ComplaintResponse.model_validate(complaint)

    async def add_attachments(
        self,
        user_id: uuid.UUID,
        complaint_id: uuid.UUID,
        files: list[UploadFile],
    ) -> list:
        from app.models.attachment import Attachment
        from app.schemas.attachment import AttachmentResponse

        complaint = await self._uow.complaints.get_by_id(complaint_id)
        if complaint is None or complaint.user_id != user_id:
            raise ValueError("Complaint not found")

        existing_count_result = await self._uow.session.scalar(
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

        upload_dir = Path(settings.upload_dir) / str(complaint_id)
        upload_dir.mkdir(parents=True, exist_ok=True)

        saved: list[AttachmentResponse] = []
        for upload in files:
            raw_name = upload.filename or "file"
            filename = _sanitize_filename(raw_name)
            file_path = upload_dir / filename
            content = await upload.read()
            await asyncio.to_thread(file_path.write_bytes, content)

            attachment = Attachment(
                complaint_id=complaint_id,
                filename=filename,
                content_type=upload.content_type or "application/octet-stream",
                file_path=str(file_path),
            )
            self._uow.session.add(attachment)
            await self._uow.session.flush()
            saved.append(AttachmentResponse.model_validate(attachment))

        await self._uow.commit()
        return saved

    async def get_history(
        self,
        complaint_id: uuid.UUID,
        role: str,
        user_id: uuid.UUID,
        limit: int = 50,
        offset: int = 0,
    ) -> list[ComplaintHistoryEntry]:
        complaint = await self._uow.complaints.get_by_id(complaint_id)
        if complaint is None:
            raise ValueError("Complaint not found")
        if role == "citizen" and complaint.user_id != user_id:
            raise ValueError("Complaint not found")
        entries = await self._uow.histories.list_by_complaint(complaint_id, limit=limit, offset=offset)
        return [ComplaintHistoryEntry.model_validate(e) for e in entries]

    async def get_map_points(self, user_id: uuid.UUID) -> list[ComplaintMapPoint]:
        complaints = await self._uow.complaints.list_map_points()
        points: list[ComplaintMapPoint] = []
        for c in complaints:
            if c.lat is None or c.lng is None:
                continue  # type guard — filter guarantees not-null
            points.append(
                ComplaintMapPoint(
                    id=c.id,
                    lat=c.lat,
                    lng=c.lng,
                    status=c.status,
                    is_own=c.user_id == user_id,
                )
            )
        return points

    async def get_stats(self, role: str, department_code: str | None) -> dict[str, int]:
        if role not in ("operator", "admin"):
            raise PermissionError("Only operators and admins can view statistics")
        return await self._uow.complaints.count_by_status(department_code)
