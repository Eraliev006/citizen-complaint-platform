---
name: Backend Testing
description: Plan, write, run, and diagnose focused tests for this FastAPI async SQLAlchemy microservice backend using service-local uv environments.
allowed-tools: Read Grep Glob Bash Edit MultiEdit Write
---

# Backend Testing Skill

Use this skill when adding tests, fixing failing tests, planning coverage, or
verifying backend changes.

## Test Strategy

Choose the narrowest test that protects the behavior:

- pure unit tests for validators, small domain rules, and settings parsing;
- use-case tests with mocked repositories/providers for orchestration;
- repository tests when SQL queries, flush behavior, or model mapping matters;
- API tests when request/response contracts, auth, or dependency wiring matters;
- integration tests when database transactions, outbox rows, Redis, RabbitMQ, or
  MinIO behavior is the actual risk.

## Async Backend Checks

- Await async SQLAlchemy calls.
- Verify Unit of Work commit/rollback behavior.
- Ensure repositories do not commit.
- Test outbox rows are saved with business state before publishing.
- For OTP flows, test TTL assumptions, hashed storage, attempt limits, resend
  cooldowns, and failure paths.

## Commands

Prefer service-local commands:

```bash
cd services/<service-name>
uv run pytest
```

If dependencies are missing:

```bash
cd services/<service-name>
uv sync
```

Do not install project dependencies globally.

## Reporting

Always report:

- what was tested;
- exact command run;
- pass/fail result;
- untested risks or required infrastructure.
