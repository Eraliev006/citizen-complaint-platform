# Services

## gateway-service

**Port:** 8000  
**Stack:** FastAPI, httpx, PyJWT, pydantic-settings

The external entry point for all client traffic. It validates JWT access tokens,
filters headers, and proxies requests to internal services. It contains no
business logic and no database connection.

**Key components:**

| Path | Responsibility |
|---|---|
| `app/middleware/auth.py` | JWT validation, public path bypass, `request.state` population |
| `app/core/jwt_handler.py` | Token decoding, expiry check, type claim enforcement |
| `app/api/v1/auth_proxy.py` | Proxy handler for `/api/v1/auth/*` routes |
| `app/proxy/header.py` | Hop-by-hop header filtering for requests and responses |
| `app/core/settings.py` | Environment-driven configuration via pydantic-settings |
| `app/main.py` | Lifespan, shared `httpx.AsyncClient`, router registration |

**Environment variables:**

| Variable | Description |
|---|---|
| `JWT_SECRET_KEY` | Shared secret for JWT signature verification (required) |
| `AUTH_SERVICE_URL` | Internal URL of auth-service (e.g. `http://auth-service:8001`) |
| `COMPLAINT_SERVICE_URL` | Internal URL of complaint-service |

---

## auth-service

**Port:** 8001  
**Stack:** FastAPI, SQLAlchemy (async), Alembic, Redis, PyJWT, pydantic-settings

Owns user identity, authentication, and OTP verification. All token issuance
and user persistence happens here.

**Key components:**

| Path | Responsibility |
|---|---|
| `app/api/v1/auth.py` | Registration, login, refresh, `/me` endpoints |
| `app/api/v1/otp.py` | OTP send and verify endpoints |
| `app/services/auth_service.py` | Registration and login business logic |
| `app/services/otp_service.py` | OTP generation, Redis storage, verification |
| `app/core/security/jwt.py` | Token creation with `type`, `sub`, `exp`, `role` claims |
| `app/models/user.py` | User model with role enum |
| `app/db/session.py` | Async SQLAlchemy session factory |

**Environment variables:**

| Variable | Description |
|---|---|
| `DATABASE_URL` | Async PostgreSQL connection string |
| `REDIS_URL` | Redis connection string |
| `JWT_SECRET_KEY` | Shared secret for JWT signing (must match gateway) |
| `JWT_ACCESS_TOKEN_EXPIRE_MINUTES` | Access token lifetime |
| `JWT_REFRESH_TOKEN_EXPIRE_DAYS` | Refresh token lifetime |

---

## complaint-service *(planned)*

**Port:** 8002  
**Stack:** FastAPI, SQLAlchemy (async), Alembic, MinIO client, pika or aio-pika

Will own the full complaint lifecycle. Key flows:

- Citizens submit complaints with optional image attachments.
- Complaints are assigned to departments and progress through statuses.
- Each complaint creation writes an outbox event in the same transaction.
- An outbox worker reads pending events and publishes to RabbitMQ.
- Receives classification results from ai-service and updates complaint data.

---

## ai-service *(planned)*

**Port:** 8003  
**Stack:** FastAPI, aio-pika, AI/ML library (TBD)

Stateless consumer. Reads complaint events from RabbitMQ, performs text and
image classification, and returns the result to complaint-service. Does not
write to any shared database.
