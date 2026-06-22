import uuid
from datetime import datetime

from pydantic import BaseModel

from app.models.enums import ComplaintPriority, ComplaintStatus


class ComplaintCreate(BaseModel):
    title: str
    description: str
    priority: ComplaintPriority = ComplaintPriority.low
    department_code: str | None = None


class UpdateComplaintStatusRequest(BaseModel):
    status: ComplaintStatus


class ComplaintResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    title: str
    description: str
    status: ComplaintStatus
    priority: ComplaintPriority
    department_code: str | None
    assigned_to: uuid.UUID | None
    assigned_at: datetime | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
