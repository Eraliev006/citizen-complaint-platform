import uuid
from datetime import datetime

from pydantic import BaseModel


class AttachmentResponse(BaseModel):
    id: uuid.UUID
    complaint_id: uuid.UUID
    filename: str
    content_type: str
    created_at: datetime

    model_config = {"from_attributes": True}
