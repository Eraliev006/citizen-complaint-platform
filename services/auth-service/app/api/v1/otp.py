from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status

from app.api.deps.auth import get_auth_service
from app.api.deps.otp import get_otp_service
from app.schemas.otp import OtpSendRequest, OtpSendResponse, OtpVerifyRequest, OtpVerifyResponse
from app.services.auth_service import AuthService
from app.services.otp_service import OtpService, simulate_send_email

router = APIRouter(prefix="/auth/otp", tags=["otp"])


@router.post("/send", response_model=OtpSendResponse, status_code=status.HTTP_202_ACCEPTED)
async def send_otp(
    body: OtpSendRequest,
    background_tasks: BackgroundTasks,
    service: Annotated[OtpService, Depends(get_otp_service)],
) -> OtpSendResponse:
    """
    Generate an OTP and schedule simulated email delivery.

    Returns 202 immediately; the background task logs the code.
    Returns 429 if a code was sent recently (cooldown active).
    """
    try:
        code = await service.send_otp(body.email)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=str(exc))
    background_tasks.add_task(simulate_send_email, body.email, code)
    return OtpSendResponse(detail="OTP sent. Check your email.")


@router.post("/verify", response_model=OtpVerifyResponse, status_code=status.HTTP_200_OK)
async def verify_otp(
    body: OtpVerifyRequest,
    service: Annotated[OtpService, Depends(get_otp_service)],
    auth_service: Annotated[AuthService, Depends(get_auth_service)],
) -> OtpVerifyResponse:
    """
    Verify the OTP code for the given email.

    Returns 200 with verified=True on success.
    Returns 400 if the code is wrong or expired.
    Returns 429 if too many incorrect attempts were made.
    """
    try:
        verified = await service.verify_otp(body.email, body.code)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=str(exc))

    if not verified:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired OTP code.",
        )
    await auth_service.activate_user(body.email)
    return OtpVerifyResponse(detail="OTP verified successfully.", verified=True)
