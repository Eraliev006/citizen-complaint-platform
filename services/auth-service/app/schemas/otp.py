from pydantic import BaseModel, EmailStr


class OtpSendRequest(BaseModel):
    email: EmailStr


class OtpVerifyRequest(BaseModel):
    email: EmailStr
    code: str


class OtpSendResponse(BaseModel):
    detail: str


class OtpVerifyResponse(BaseModel):
    detail: str
    verified: bool
