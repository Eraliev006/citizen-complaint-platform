import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps.department import get_department_service
from app.schemas.department import AssignOperatorRequest, DepartmentCreate, DepartmentResponse
from app.services.department_service import DepartmentService

router = APIRouter(prefix="/departments", tags=["departments"])


@router.post("", response_model=DepartmentResponse, status_code=status.HTTP_201_CREATED)
async def create_department(
    body: DepartmentCreate,
    service: Annotated[DepartmentService, Depends(get_department_service)],
) -> DepartmentResponse:
    try:
        return await service.create_department(body)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc))


@router.get("", response_model=list[DepartmentResponse], status_code=status.HTTP_200_OK)
async def list_departments(
    service: Annotated[DepartmentService, Depends(get_department_service)],
) -> list[DepartmentResponse]:
    return await service.list_departments()


@router.post(
    "/{department_id}/operators",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def assign_operator(
    department_id: uuid.UUID,
    body: AssignOperatorRequest,
    service: Annotated[DepartmentService, Depends(get_department_service)],
) -> None:
    try:
        await service.assign_operator(department_id, body.user_id)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
