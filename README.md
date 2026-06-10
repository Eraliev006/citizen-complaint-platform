# College Citizen Complaint System

Student practice and portfolio project: a citizen complaint management system
with AI-assisted classification, asynchronous processing, OTP verification, and
microservice architecture.

## Planned Services

- `gateway-service` - external API entry point for frontend clients.
- `auth-service` - authentication, authorization, JWT, and OTP verification.
- `complaint-service` - complaint lifecycle, departments, statuses, reports,
  attachments, and outbox events.
- `ai-service` - image/text analysis, classification, priority suggestion, and
  AI summaries.
- `frontend` - web interface.

## Local Ports

| Component | URL |
| --- | --- |
| Gateway service | `http://localhost:8000/health` |
| Auth service | `http://localhost:8001/health` |
| Complaint service | `http://localhost:8002/health` |
| AI service | `http://localhost:8003/health` |
| Auth PostgreSQL | `localhost:5433` |
| Complaint PostgreSQL | `localhost:5434` |
| Redis | `localhost:6379` |
| RabbitMQ Management | `http://localhost:15672` |
| MinIO Console | `http://localhost:9001` |

## Infrastructure

- PostgreSQL for service-owned relational data.
- Redis for OTP and short-lived security data.
- RabbitMQ for asynchronous service communication and retries.
- MinIO for complaint image storage.

## Architecture Notes

This project intentionally uses separate services to practice real backend
architecture. Each service should own its code, configuration, persistence, and
tests.

The complaint flow should prefer asynchronous processing:

1. Citizen creates a complaint.
2. Complaint service stores complaint data and an outbox event.
3. Outbox worker publishes the event to RabbitMQ.
4. AI service consumes the event and analyzes the complaint.
5. Complaint service receives the AI result and updates classification data.

## Local Development

The target local startup command is:

```bash
docker compose up --build
```

The compose configuration starts infrastructure and the initial FastAPI service
skeletons.

Python services use `uv` and a virtual environment.
Each service pins the local Python version with `.python-version` and commits
its own `uv.lock`.

For local work inside one service:

```bash
cd services/auth-service
uv sync
uv run uvicorn app.main:app --reload --port 8001
```

Do not install packages globally for project development. Add dependencies to
the service `pyproject.toml`, then run `uv sync`.

## Project Rules

- Agent collaboration rules: [`AGENTS.md`](AGENTS.md)
- Git workflow: [`docs/git-workflow.md`](docs/git-workflow.md)
