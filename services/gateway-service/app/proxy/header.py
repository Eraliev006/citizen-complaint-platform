
REQUEST_EXCLUDED_HEADERS = {
    'host',
    'connection',
    'keep-alive',
    'proxy-authenticate',
    'proxy-authorization',
    'te',
    'trailer',
    'transfer-encoding',
    'upgrade',
    'content-length'
}

RESPONSE_EXCLUDED_HEADERS = {
    'connection',
    'keep-alive',
    'transfer-encoding',
    'content-length'
}

def filter_request_headers(headers) -> dict[str, str]:
    return {
        key: value
        for key, value in headers.items()
        if key.lower() not in REQUEST_EXCLUDED_HEADERS
    }
    
def filter_response_headers(headers) -> dict[str, str]:
    return {
        key: value
        for key, value in headers.items()
        if key.lower() not in RESPONSE_EXCLUDED_HEADERS
    }