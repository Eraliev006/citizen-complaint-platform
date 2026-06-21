import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Header, HTTPException, UploadFile, status

from app.api.deps.complaint import get_complaint_service
from app.schemas.attachment import AttachmentResponse
from app.schemas.complaint import ComplaintCreate, ComplaintResponse
from app.services.complaint_service import ComplaintService

router = APIRouter(prefix="/api/v1/complaints", tags=["complaints"])


def _parse_user_id(x_user_id: str) -> uuid.UUID:
    try:
        return uuid.UUID(x_user_id)
    except (ValueError, AttributeError):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid X-User-Id header",
        )


@router.post("", response_model=ComplaintResponse, status_code=status.HTTP_201_CREATED)
async def create_complaint(
    body: ComplaintCreate,
    service: Annotated[ComplaintService, Depends(get_complaint_service)],
    x_user_id: Annotated[str, Header()],
) -> ComplaintResponse:
    user_id = _parse_user_id(x_user_id)
    return await service.create_complaint(user_id, body)


@router.get("", response_model=list[ComplaintResponse], status_code=status.HTTP_200_OK)
async def list_complaints(
    service: Annotated[ComplaintService, Depends(get_complaint_service)],
    x_user_id: Annotated[str, Header()],
    offset: int = 0,
    limit: int = 20,
) -> list[ComplaintResponse]:
    user_id = _parse_user_id(x_user_id)
    return await service.list_complaints(user_id, offset, limit)


@router.get(
    "/{complaint_id}",
    response_model=ComplaintResponse,
    status_code=status.HTTP_200_OK,
)
async def get_complaint(
    complaint_id: uuid.UUID,
    service: Annotated[ComplaintService, Depends(get_complaint_service)],
    x_user_id: Annotated[str, Header()],
) -> ComplaintResponse:
    user_id = _parse_user_id(x_user_id)
    try:
        return await service.get_complaint(user_id, complaint_id)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))


@router.post(
    "/{complaint_id}/attachments",
    response_model=list[AttachmentResponse],
    status_code=status.HTTP_201_CREATED,
)
async def add_attachments(
    complaint_id: uuid.UUID,
    service: Annotated[ComplaintService, Depends(get_complaint_service)],
    x_user_id: Annotated[str, Header()],
    files: list[UploadFile],
) -> list[AttachmentResponse]:
    user_id = _parse_user_id(x_user_id)
    try:
        return await service.add_attachments(user_id, complaint_id, files)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
