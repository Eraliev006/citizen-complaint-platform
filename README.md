# Citizen Complaint Platform

A portfolio-grade microservice backend for citizen complaint management with AI-assisted classification, asynchronous processing, OTP verification, and role-based access control.

![Python](https://img.shields.io/badge/Python-3.12-blue?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791?logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-7-DC382D?logo=redis&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![RabbitMQ](https://img.shields.io/badge/RabbitMQ-3-FF6600?logo=rabbitmq&logoColor=white)

---

## Architecture

```
                    ┌──────────────────────────────────────┐
                    │           gateway-service            │
                    │      JWT validation · routing        │
                    └───────────┬─────────────┬────────────┘
                                │             │
            ┌───────────────────┘             └─────────────────────┐
            ▼                                                        ▼
┌───────────────────────┐                          ┌────────────────────────────┐
│      auth-service     │                          │      complaint-service     │
│  register · login     │                          │  complaints · statuses     │
│  JWT · OTP · refresh  │                          │  attachments · outbox      │
└──────────┬────────────┘                          └────────────┬───────────────┘
           │                                                     │
     ┌─────┴──────┐                                   ┌─────────┴──────┐
     │ PostgreSQL │  Redis (OTP)                      │   PostgreSQL   │
     └────────────┘                                   └────────────────┘
                                                                │ outbox worker
                                                      ┌─────────▼──────┐
                                                      │   RabbitMQ     │
                                                      └─────────┬──────┘
                                                                │
                                                      ┌─────────▼──────┐
                                                      │   ai-service   │
                                                      │ classification │
                                                      └────────────────┘
```

---

## Services

| Service | Status | Responsibility |
|---|---|---|
| `gateway-service` | Done | External entry point — JWT validation, routing, header filtering |
| `auth-service` | Done | Registration, login, JWT (access + refresh), OTP via Redis |
| `complaint-service` | In progress | Complaint lifecycle, departments, statuses, attachments, outbox events |
| `ai-service` | Planned | AI classification, priority suggestion, text and image analysis |
| `frontend` | Planned | Web interface for citizens and administrators |

---

## Tech Stack

| Layer | Technology |
|---|---|
| API framework | FastAPI + Uvicorn |
| Async ORM | SQLAlchemy (async) + Alembic |
| Schema validation | Pydantic v2 + pydantic-settings |
| Auth | JWT (PyJWT) + OTP |
| Cache / OTP store | Redis |
| Message broker | RabbitMQ |
| File storage | MinIO |
| HTTP proxy client | httpx (async) |
| Package manager | uv |
| Containerization | Docker + Docker Compose |

---

## Key Design Decisions

**Gateway-first routing** — all external traffic enters through the gateway which validates the JWT and injects `X-User-Id` / `X-User-Role` headers before forwarding to internal services. Internal services trust these headers instead of re-validating tokens.

**Access / refresh separation** — the JWT middleware rejects refresh tokens on protected routes by checking the `type` claim. Refresh tokens can only be used on the `/refresh` endpoint.

**OTP in Redis** — one-time codes are stored with a short TTL. The auth-service issues them during registration and sensitive flows. Raw token codes are never logged.

**Outbox pattern** — complaint events are saved in the same database transaction as the business state change, then published asynchronously to RabbitMQ. This guarantees at-least-once delivery without distributed transactions.

**Service-owned databases** — each service owns its own PostgreSQL instance and Alembic migrations. No shared schema across services.

---

## Local Setup

**Requirements:** Docker, Docker Compose

```bash
git clone https://github.com/Eraliev006/citizen-complaint-platform.git
cd citizen-complaint-platform
```

Copy environment files:

```bash
cp services/gateway-service/.env.example services/gateway-service/.env
cp services/auth-service/.env.example services/auth-service/.env
```

Start all services:

```bash
docker compose up --build
```

---

## Local Ports

| Service | URL |
|---|---|
| Gateway | `http://localhost:8000` |
| Auth service | `http://localhost:8001` |
| Complaint service | `http://localhost:8002` |
| AI service | `http://localhost:8003` |
| Auth PostgreSQL | `localhost:5433` |
| Complaint PostgreSQL | `localhost:5434` |
| Redis | `localhost:6379` |
| RabbitMQ Management | `http://localhost:15672` |
| MinIO Console | `http://localhost:9001` |

---

## API Overview

All client requests go through the gateway at `http://localhost:8000`.

### Auth endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | Register a new user |
| `POST` | `/api/v1/auth/login` | Public | Login, receive access + refresh tokens |
| `POST` | `/api/v1/auth/refresh` | Public | Exchange refresh token for new access token |
| `GET` | `/api/v1/auth/me` | Bearer | Get current user profile |
| `POST` | `/api/v1/auth/otp/send` | Public | Send OTP code to email |
| `POST` | `/api/v1/auth/otp/verify` | Public | Verify OTP code |

---

## Working Inside a Single Service

```bash
cd services/auth-service
uv sync
uv run uvicorn app.main:app --reload --port 8001
```

Do not install dependencies globally. Always use the service-local `uv` environment.

---

## Documentation

| Document | Description |
|---|---|
| [Architecture](docs/architecture.md) | System design, service responsibilities, data flow |
| [Security](docs/security.md) | JWT, OTP, Redis — security decisions and trade-offs |
| [Services](docs/services.md) | Per-service description, boundaries, and stack |
| [Git Workflow](docs/git-workflow.md) | Branch strategy, commit conventions, PR rules |
