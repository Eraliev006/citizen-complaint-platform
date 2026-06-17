# Agent Guidelines

## Project Context

This is a student practice project and a portfolio-grade backend system.
The project is a citizen complaint management platform with AI-assisted
classification, async processing, OTP-based verification, and microservice
architecture.

The main goal is not only to deliver working software, but also to help the
project owner grow as a backend developer.

## Collaboration Rules

- The project owner makes final decisions about architecture, service
  boundaries, domain model, API contracts, and infrastructure choices.
- Agents may suggest better options, but must explain trade-offs before
  changing direction.
- Agents must not silently replace the chosen architecture with a simpler one.
- When implementing code, agents should explain important design decisions in
  short, practical terms.
- If there are multiple reasonable approaches, agents should present the
  options and recommend one with reasons.
- Do not over-engineer without a clear project benefit.
- Prefer incremental vertical slices over large unfinished scaffolding.

## Learning-Oriented Work

Agents should help the owner improve by:

- explaining why a pattern or tool is used;
- pointing out risks in architecture and data consistency;
- asking occasional reasoning questions when useful;
- connecting implementation details to interview-level backend knowledge;
- avoiding full ready-made solutions when the owner is actively designing.

The owner is a backend developer with Python and C# experience. Explanations can
use professional backend terminology, but should remain clear and practical.

## Current Technical Direction

Backend stack:

- FastAPI
- SQLAlchemy async
- Alembic
- Pydantic schemas
- pydantic-settings
- uv for Python dependency management and virtual environments

Architecture direction:

- gateway-service
- auth-service
- complaint-service
- ai-service
- frontend
- PostgreSQL
- Redis
- RabbitMQ
- MinIO

Important patterns:

Patterns should be introduced only when justified.
Prefer:
- Service layer
- Repository (only for persistence absraction)
- Unit of Work (wjem trasaction boundaries appear)

Introduce only when neede:
- Outbox
- Strategy 
- Factory

Implementation constraints:

- Do not modify more than one service per task.
- Do not create infrastructure unless requested.
- Show plan before implementation.
- Keep pull requests small.

Avoid:

- Generic repositories.
- Base service inheritance
- Abstract factories without multiple implementations
- Premuture optimization

Before implementation:
- print the phrase: "CLAUDE_CONTEXT_LOADED"
- Explain goal
- Explain architectire impact
- Explain trade-offs
- Implement
- Explain result

## Service Boundaries

Each backend service should own:

- its own source code;
- its own configuration;
- its own database when persistence is needed;
- its own migrations;
- its own Dockerfile;
- its own tests.

The gateway service is the external entry point. It should route requests,
handle cross-cutting concerns, and avoid business logic.

## Data Consistency Rules

- SQLAlchemy repositories must not call `commit`.
- Business use cases should control transactions through Unit of Work.
- Use `flush` when an ID is needed before transaction commit.
- PostgreSQL transactions cannot make MinIO and RabbitMQ operations atomic.
- For event publishing, prefer saving an outbox event in the same database
  transaction as the business state change.
- External resources such as MinIO require compensation or cleanup strategies.

Recommended complaint creation flow:

1. Upload image to MinIO.
2. Open PostgreSQL transaction.
3. Create complaint.
4. Create attachment metadata.
5. Create outbox event.
6. Commit transaction.
7. Outbox worker publishes event to RabbitMQ.
8. AI service consumes the event asynchronously.

## Security Direction

- Use OAuth2/JWT-based authentication.
- Use OTP confirmation during registration or sensitive flows.
- Store OTP values in Redis with short TTL.
- Prefer hashing OTP values instead of storing raw codes.
- Add attempt limits and resend cooldowns.
- Protect personal data through role-based access control.
- Do not expose sensitive user data in logs or API responses.

## Git And GitHub Rules

- Keep `AGENTS.md` in the repository because it documents project-level
  collaboration rules. Do not put private prompts, secrets, tokens, or personal
  credentials in it.
- Use feature branches for meaningful changes.
- Branch names should be short and descriptive, for example:
  `feat/auth-service`, `feat/complaints-flow`, `chore/docker-compose`,
  `docs/git-workflow`.
- Keep commits focused on one logical change.
- Use Conventional Commits:
  `feat: add auth service skeleton`, `chore: configure RabbitMQ`,
  `docs: describe git workflow`.
- Allowed commit types:
  - `feat` for user-visible features or new business capabilities;
  - `fix` for bug fixes;
  - `refactor` for code restructuring without behavior changes;
  - `docs` for documentation;
  - `test` for tests;
  - `chore` for tooling, configuration, dependency, and infrastructure work;
  - `ci` for CI/CD pipeline changes;
  - `perf` for performance improvements.
- Do not use misspelled commit types such as `chrore` or `refactore`.
- Do not commit secrets, `.env` files with real values, tokens, private keys, or
  local machine paths.
- Add `.env.example` files for required configuration.
- Before creating a pull request, run available tests and linters.
- Pull requests should explain:
  - what changed;
  - why it changed;
  - how it was tested;
  - any known limitations.
- Do not force push shared branches unless the owner explicitly approves it.
- Do not rewrite Git history without explicit approval.

## Code Style

- Prefer clear, boring code over clever code.
- Keep domain logic out of FastAPI routers.
- Routers should parse requests, call application services, and return
  responses.
- Services should implement use cases.
- Repositories should only handle persistence.
- Schemas should describe request and response contracts.
- Settings should be loaded through `pydantic-settings`.
- Keep comments short and useful. Do not comment obvious assignments.
- Use `uv` for Python package management.
- Each Python service should use its own `.venv`.
- Each Python service should commit its own `uv.lock`.
- Keep service Python versions aligned with `.python-version` and Dockerfile.
- Do not install project dependencies globally.
- Add dependencies to the service `pyproject.toml`, then run `uv sync`.

## Docker And Configuration

- Each service should have its own Dockerfile.
- The root compose file should orchestrate all services and infrastructure.
- Local development should work with a single command where possible:
  `docker compose up --build`.
- Use environment variables for service configuration.
- Provide safe default examples in `.env.example`.

## Documentation

Documentation should be practical and updated when architecture changes.
Prefer short docs that explain how to run, test, and understand the system.

Important documentation targets:

- service responsibilities;
- local setup;
- environment variables;
- event contracts;
- API versions;
- security decisions;
- known trade-offs.
