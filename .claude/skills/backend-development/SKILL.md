---
name: Backend Development
description: Implement backend vertical slices in this FastAPI microservice project using the chosen service boundaries, Unit of Work, repositories, outbox, uv, and Docker conventions.
allowed-tools: Read Grep Glob Bash Edit MultiEdit Write
---

# Backend Development Skill

Use this skill when implementing features, refactors, service skeletons,
configuration, migrations, or infrastructure for this project.

## Workflow

1. Locate the affected service and inspect its existing patterns first.
2. Name the use case and transaction boundary before editing.
3. Keep routers thin: parse request, call application service, return response.
4. Put orchestration and business decisions in application services/use cases.
5. Put SQL-only persistence in repositories.
6. Use Unit of Work for transaction boundaries. Repositories must not commit.
7. Add outbox records in the same database transaction as business state when an
   event must be published reliably.
8. Use settings from `pydantic-settings`; document required variables in
   `.env.example`.
9. Add or update focused tests for changed behavior.
10. Run the smallest meaningful service-local command with `uv`.

## Design Defaults

- Prefer incremental vertical slices over large scaffolding.
- Keep each service independently runnable and testable.
- Avoid changing service boundaries without explaining the trade-off.
- Use clear, boring Python and explicit names.
- Do not install dependencies globally; update the service `pyproject.toml` and
  run `uv sync` when dependencies change.

## Completion Report

Report changed files, design decisions, tests run, and known limitations.
