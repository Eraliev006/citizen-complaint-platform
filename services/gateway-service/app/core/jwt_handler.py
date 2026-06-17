import jwt

from fastapi import HTTPException, status

from app.core.settings import get_settings

settings = get_settings()

def validate_token(
    token: str, expected_type: str
) -> dict:
    
    try:
        payload = jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.JWT_ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(detail="Token has expired", status_code=status.HTTP_401_UNAUTHORIZED)
    except jwt.InvalidTokenError:
        raise HTTPException(detail="Invalid token", status_code=status.HTTP_401_UNAUTHORIZED)
    
    if payload.get('type') != expected_type:
        raise HTTPException(detail='invalid token type', status_code=status.HTTP_401_UNAUTHORIZED)
    
    return payload