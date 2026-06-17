from fastapi import Depends, HTTPException, Request, status
from fastapi.responses import JSONResponse
from fastapi.security import HTTPBearer
from starlette.middleware.base import BaseHTTPMiddleware


from app.core.jwt_handler import validate_token
from app.core.settings import Settings, get_settings

settings: Settings = get_settings()


class AuthMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        path = request.url.path
        
        if path in settings.AUTH_PUBLIC_PATHS:
            return await call_next(request)
        
        try:
            auth_header = request.headers.get("Authorization")
            if not auth_header or not auth_header.startswith("Bearer "):
                return JSONResponse(
                    status_code=401,
                    content={"detail": "Not authenticated"}
                )
            
            token = auth_header.split(" ")[1]
            payload = validate_token(token, expected_type="access")
            request.state.user_id = payload.get("sub")
            request.state.role = payload.get("role")
            
            return await call_next(request)
            
        except HTTPException as e:
            return JSONResponse(
                status_code=e.status_code,
                content={"detail": e.detail}
            )
