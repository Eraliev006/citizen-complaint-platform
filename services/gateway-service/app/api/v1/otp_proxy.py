from fastapi import APIRouter, Request, Response

from app.core.settings import get_settings
from app.proxy.header import filter_request_headers, filter_response_headers

router = APIRouter(prefix="/api/v1/otp")

settings = get_settings()


@router.api_route("/{path:path}", methods=["GET", "POST", "PUT", "PATCH", "DELETE"])
async def otp_proxy(path: str, request: Request) -> Response:
    client = request.app.state.http_client
    url = f"{settings.AUTH_SERVICE_URL}/api/v1/auth/otp/{path}"

    body = await request.body()
    request_headers = filter_request_headers(request.headers)

    response = await client.request(
        request.method, url, content=body,
        headers=request_headers, params=request.query_params
    )

    return Response(
        content=response.content,
        status_code=response.status_code,
        headers=filter_response_headers(response.headers),
        media_type=response.headers.get("content-type"),
    )
