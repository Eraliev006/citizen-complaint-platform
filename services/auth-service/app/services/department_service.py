import uuid

from app.core.unit_of_work import UnitOfWork
from app.models.enums import UserRole
from app.schemas.department import DepartmentCreate, DepartmentResponse


class DepartmentService:
    def __init__(self, uow: UnitOfWork) -> None:
        self._uow = uow

    async def create_department(self, data: DepartmentCreate) -> DepartmentResponse:
        existing = await self._uow.departments.get_by_code(data.code)
        if existing:
            raise ValueError(f"Department with code '{data.code}' already exists")
        dept = await self._uow.departments.create(name=data.name, code=data.code)
        await self._uow.commit()
        return DepartmentResponse.model_validate(dept)

    async def list_departments(self) -> list[DepartmentResponse]:
        depts = await self._uow.departments.list()
        return [DepartmentResponse.model_validate(d) for d in depts]

    async def assign_operator(
        self, department_id: uuid.UUID, user_id: uuid.UUID
    ) -> None:
        dept = await self._uow.departments.get_by_id(department_id)
        if dept is None:
            raise ValueError("Department not found")
        user = await self._uow.users.get_by_id(user_id)
        if user is None:
            raise ValueError("User not found")
        if user.role != UserRole.operator:
            raise ValueError("Only operators can be assigned to departments")
        await self._uow.users.assign_department(user, department_id)
        await self._uow.commit()
