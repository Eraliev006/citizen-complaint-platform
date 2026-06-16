---
name: Backend Review
description: Review this complaint-management backend for architecture boundaries, security, async persistence, transactions, outbox reliability, and test gaps.
allowed-tools: Read Grep Glob Bash
---

# Backend Review Skill

Use this skill when reviewing code, PRs, architecture changes, service
boundaries, security-sensitive flows, or data consistency changes.

## Review Order

1. Identify the changed service and affected boundary.
2. Check whether routers, services, repositories, schemas, and settings keep
   their intended responsibilities.
3. Check transaction control: use cases or Unit of Work own commits;
   repositories do not commit.
4. Check cross-resource consistency: PostgreSQL, RabbitMQ, Redis, and MinIO are
   not atomic together. Prefer outbox events and explicit compensation.
5. Check security: JWT/OTP handling, Redis TTLs, hashed OTP values, attempt
   limits, resend cooldowns, RBAC, and sensitive data in logs/responses.
6. Check async correctness: awaited database calls, session lifetime, lazy-load
   risks, and migration consistency.
7. Check tests: focus on changed behavior and high-risk paths.

## Output Format

Lead with findings, ordered by severity. For each finding include:

- severity;
- file and line when available;
- what can break;
- a practical fix.

Then include open questions, test gaps, and a short summary. If no issues are
found, state that clearly and mention any remaining runtime risk.
