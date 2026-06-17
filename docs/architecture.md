# Architecture

## Overview

The platform is built as a set of independent backend services. Each service owns
its source code, configuration, database, migrations, and tests. Services
communicate through the gateway (synchronous HTTP) and RabbitMQ (asynchronous events).

## Service Responsibilities

### gateway-service

The only publicly exposed service. Responsibilities:

- Validate JWT access tokens on protected routes.
- Strip and inject HTTP headers before forwarding (`X-User-Id`, `X-User-Role`).
- Route requests to the correct internal service via a shared `httpx.AsyncClient`.
- Enforce public vs. protected path separation.
- No business logic, no database access.

### auth-service

Owns everything related to identity. Responsibilities:

- User registration and login.
- JWT creation: access tokens (short TTL) and refresh tokens (long TTL).
- OTP generation, storage in Redis, and verification.
- Token refresh flow.
- Owns its own PostgreSQL database and Alembic migrations.

### complaint-service *(planned)*

Owns the complaint domain. Responsibilities:

- Create, update, and track complaints.
- Manage complaint statuses and department assignment.
- Store file attachment metadata (MinIO holds the files).
- Write outbox events in the same transaction as complaint state changes.
- Outbox worker publishes events to RabbitMQ.

### ai-service *(planned)*

Consumes complaint events from RabbitMQ. Responsibilities:

- Classify complaint category from text and images.
- Suggest priority level.
- Return classification result to the complaint service.
- No direct database writes to the complaint database.

## Request Flow (authenticated)

```
Client
  │
  ▼
gateway-service
  │  validate JWT
  │  strip hop-by-hop headers
  │  inject X-User-Id, X-User-Role
  ▼
auth-service / complaint-service
  │  read X-User-Id from header
  │  execute business logic
  ▼
PostgreSQL / Redis
```

## Complaint Creation Flow

```
1. Client uploads image → MinIO
2. Client sends POST /complaints → gateway → complaint-service
3. complaint-service opens PostgreSQL transaction:
   a. Insert complaint row
   b. Insert attachment metadata row
   c. Insert outbox event row
   d. Commit
4. Outbox worker polls outbox table
5. Worker publishes event to RabbitMQ
6. ai-service consumes event
7. ai-service calls back complaint-service with classification result
8. complaint-service updates complaint with AI data
```

This flow avoids distributed transactions. MinIO upload happens before the
transaction; if the transaction fails, a cleanup task removes the orphaned file.

## Data Ownership

| Service | Database | Owns |
|---|---|---|
| auth-service | auth-db (PostgreSQL) | users, roles |
| complaint-service | complaint-db (PostgreSQL) | complaints, attachments, outbox, departments |
| ai-service | none | stateless consumer |
| gateway-service | none | stateless proxy |

## Infrastructure

| Component | Purpose |
|---|---|
| PostgreSQL | Relational persistence per service |
| Redis | OTP codes, short-lived tokens |
| RabbitMQ | Async event delivery between services |
| MinIO | Complaint image and file storage |
