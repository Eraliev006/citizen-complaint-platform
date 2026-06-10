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

The compose configuration will be filled as services are created.

## Project Rules

- Agent collaboration rules: [`AGENTS.md`](AGENTS.md)
- Git workflow: [`docs/git-workflow.md`](docs/git-workflow.md)
