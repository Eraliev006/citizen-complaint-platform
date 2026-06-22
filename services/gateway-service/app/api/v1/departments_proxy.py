from fastapi import APIRouter, Request, Response

from app.core.settings import get_settings
from app.proxy.header import filter_request_headers, filter_response_headers

router = APIRouter(prefix="/api/v1/departments", tags=["departments"])

settings = get_settings()


async def _proxy(request: Request, downstream_url: str) -> Response:
    client = request.app.state.http_client
    body = await request.body()
    headers = filter_request_headers(request.headers)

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


@router.api_route("", methods=["GET", "POST", "PUT", "PATCH", "DELETE"])
async def departments_proxy_root(request: Request) -> Response:
    url = f"{settings.AUTH_SERVICE_URL}/api/v1/departments"
    return await _proxy(request, url)


@router.api_route("/{path:path}", methods=["GET", "POST", "PUT", "PATCH", "DELETE"])
async def departments_proxy(path: str, request: Request) -> Response:
    url = f"{settings.AUTH_SERVICE_URL}/api/v1/departments/{path}"
    return await _proxy(request, url)
