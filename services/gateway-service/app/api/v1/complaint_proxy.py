from fastapi import APIRouter, Request, Response

from app.core.settings import get_settings
from app.proxy.header import filter_request_headers, filter_response_headers

router = APIRouter(prefix="/api/v1/complaints", tags=["complaints"])

settings = get_settings()


def _inject_identity(headers: dict[str, str], request: Request) -> dict[str, str]:
    """Add X-User-Id and X-User-Role to forwarded headers from request state."""
    user_id = getattr(request.state, "user_id", None)
    role = getattr(request.state, "role", None)
    if user_id:
        headers["x-user-id"] = str(user_id)
    if role:
        headers["x-user-role"] = str(role)
    return headers


async def _proxy(request: Request, downstream_url: str) -> Response:
    client = request.app.state.http_client
    body = await request.body()
    headers = filter_request_headers(request.headers)
    headers = _inject_identity(headers, request)

    response = await client.request(
        request.method,
        downstream_url,
        content=body,
        headers=headers,
        params=request.query_params,
    )

    return Response(
        content=response.content,
        status_code=response.status_code,
        headers=filter_response_headers(response.headers),
        media_type=response.headers.get("content-type"),
    )


# Matches /api/v1/complaints  (empty path segment)
@router.api_route("", methods=["GET", "POST", "PUT", "PATCH", "DELETE"])
async def complaint_proxy_root(request: Request) -> Response:
    url = f"{settings.COMPLAINT_SERVICE_URL}/api/v1/complaints"
    return await _proxy(request, url)


# Matches /api/v1/complaints/<anything>
@router.api_route("/{path:path}", methods=["GET", "POST", "PUT", "PATCH", "DELETE"])
async def complaint_proxy(path: str, request: Request) -> Response:
    url = f"{settings.COMPLAINT_SERVICE_URL}/api/v1/complaints/{path}"
    return await _proxy(request, url)
