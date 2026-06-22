import uuid
from datetime import datetime

from pydantic import BaseModel

from app.models.enums import ComplaintStatus


class ComplaintHistoryEntry(BaseModel):
    id: uuid.UUID
    complaint_id: uuid.UUID
    old_status: ComplaintStatus
    new_status: ComplaintStatus
    changed_by: uuid.UUID | None
    created_at: datetime

    model_config = {"from_attributes": True}
