import hashlib
import json
import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, Header, HTTPException, Query, UploadFile, status
from fastapi.responses import JSONResponse

from app.api.deps.complaint import get_complaint_service
from app.schemas.attachment import AttachmentResponse
from app.schemas.complaint import ComplaintCreate, ComplaintMapPoint, ComplaintResponse, UpdateComplaintStatusRequest
from app.schemas.complaint_history import ComplaintHistoryEntry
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


@router.get("/stats", status_code=status.HTTP_200_OK)
async def get_stats(
    service: Annotated[ComplaintService, Depends(get_complaint_service)],
    x_user_id: Annotated[str, Header()],
    x_user_role: Annotated[str, Header()] = "citizen",
    x_department_code: Annotated[str | None, Header()] = None,
) -> dict[str, int]:
    _parse_user_id(x_user_id)
    try:
        return await service.get_stats(x_user_role, x_department_code)
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))


@router.get("/map", response_model=list[ComplaintMapPoint], status_code=status.HTTP_200_OK)
async def get_map_points(
    service: Annotated[ComplaintService, Depends(get_complaint_service)],
    x_user_id: Annotated[str, Header()],
) -> list[ComplaintMapPoint]:
    user_id = _parse_user_id(x_user_id)
    return await service.get_map_points(user_id)


@router.get("", response_model=list[ComplaintResponse], status_code=status.HTTP_200_OK)
async def list_complaints(
    service: Annotated[ComplaintService, Depends(get_complaint_service)],
    x_user_id: Annotated[str, Header()],
    x_user_role: Annotated[str, Header()] = "citizen",
    x_department_code: Annotated[str | None, Header()] = None,
    offset: int = 0,
    limit: int = 20,
) -> JSONResponse:
    user_id = _parse_user_id(x_user_id)
    try:
        complaints = await service.list_complaints(
            user_id, x_user_role, x_department_code, offset, limit
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    body = json.dumps([c.model_dump(mode="json") for c in complaints], default=str)
    etag = f'W/"{hashlib.md5(body.encode()).hexdigest()}"'
    return JSONResponse(
        content=json.loads(body),
        headers={"ETag": etag, "Cache-Control": "no-cache"},
    )


@router.get(
    "/{complaint_id}",
    response_model=ComplaintResponse,
    status_code=status.HTTP_200_OK,
)
async def get_complaint(
    complaint_id: uuid.UUID,
    service: Annotated[ComplaintService, Depends(get_complaint_service)],
    x_user_id: Annotated[str, Header()],
    x_user_role: Annotated[str, Header()] = "citizen",
    x_department_code: Annotated[str | None, Header()] = None,
) -> JSONResponse:
    user_id = _parse_user_id(x_user_id)
    try:
        complaint = await service.get_complaint(user_id, complaint_id, x_user_role, x_department_code)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    body = json.dumps(complaint.model_dump(mode="json"), default=str)
    etag = f'W/"{hashlib.md5(body.encode()).hexdigest()}"'
    return JSONResponse(
        content=json.loads(body),
        headers={"ETag": etag, "Cache-Control": "no-cache"},
    )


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


@router.patch(
    "/{complaint_id}/status",
    response_model=ComplaintResponse,
    status_code=status.HTTP_200_OK,
)
async def update_complaint_status(
    complaint_id: uuid.UUID,
    body: UpdateComplaintStatusRequest,
    service: Annotated[ComplaintService, Depends(get_complaint_service)],
    x_user_id: Annotated[str, Header()],
    x_user_role: Annotated[str, Header()] = "citizen",
) -> ComplaintResponse:
    user_id = _parse_user_id(x_user_id)
    try:
        return await service.update_status(user_id, complaint_id, body.status, x_user_role)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    except LookupError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail=str(exc)
        )


@router.patch(
    "/{complaint_id}/assign",
    response_model=ComplaintResponse,
    status_code=status.HTTP_200_OK,
)
async def assign_complaint(
    complaint_id: uuid.UUID,
    service: Annotated[ComplaintService, Depends(get_complaint_service)],
    x_user_id: Annotated[str, Header()],
    x_user_role: Annotated[str, Header()] = "citizen",
) -> ComplaintResponse:
    operator_id = _parse_user_id(x_user_id)
    try:
        return await service.assign_complaint(operator_id, complaint_id, x_user_role)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))


@router.get(
    "/{complaint_id}/history",
    response_model=list[ComplaintHistoryEntry],
    status_code=status.HTTP_200_OK,
)
async def get_complaint_history(
    complaint_id: uuid.UUID,
    service: Annotated[ComplaintService, Depends(get_complaint_service)],
    x_user_id: Annotated[str, Header()],
    x_user_role: Annotated[str, Header()] = "citizen",
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
) -> list[ComplaintHistoryEntry]:
    user_id = _parse_user_id(x_user_id)
    try:
        return await service.get_history(complaint_id, x_user_role, user_id, limit=limit, offset=offset)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
