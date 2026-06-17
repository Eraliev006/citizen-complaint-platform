import enum


class UserRole(str, enum.Enum):
    citizen = "citizen"
    operator = "operator"
    admin = "admin"


class UserStatus(str, enum.Enum):
    pending_activation = "pending_activation"
    active = "active"
    blocked = "blocked"
