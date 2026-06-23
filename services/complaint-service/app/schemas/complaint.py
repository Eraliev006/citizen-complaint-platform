import uuid
from datetime import datetime

from pydantic import BaseModel

from app.models.enums import ComplaintPriority, ComplaintStatus


class ComplaintMapPoint(BaseModel):
    """Lightweight map point returned by GET /complaints/map.

    Contains only location and status — no personal data exposed.
    is_own is computed server-side from the caller's user_id.
    """

    id: uuid.UUID
    lat: float
    lng: float
    status: ComplaintStatus
    is_own: bool


class ComplaintCreate(BaseModel):
    title: str
    description: str
    priority: ComplaintPriority = ComplaintPriority.low
    department_code: str | None = None
    lat: float | None = None
    lng: float | None = None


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
    lat: float | None
    lng: float | None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
