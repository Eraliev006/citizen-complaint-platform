import enum


class ComplaintStatus(str, enum.Enum):
    created = "created"
    assigned = "assigned"
    processing = "processing"
    resolved = "resolved"
    rejected = "rejected"


class ComplaintPriority(str, enum.Enum):
    low = "low"
    medium = "medium"
    high = "high"
