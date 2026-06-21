import uuid
from datetime import datetime

from pydantic import BaseModel

from app.models.enums import ComplaintPriority, ComplaintStatus


class ComplaintCreate(BaseModel):
    title: str
    description: str
    priority: ComplaintPriority = ComplaintPriority.low


class ComplaintResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    title: str
    description: str
    status: ComplaintStatus
    priority: ComplaintPriority
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
