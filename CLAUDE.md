@AGENTS.md

## Claude Code Setup

This repository uses Claude Code project configuration in `.claude/`.

- Use project subagents from `.claude/agents/` when the user asks for a
  dedicated role such as review, development, or testing.
- Use project skills from `.claude/skills/` for repeatable workflows that should
  stay consistent across sessions.
- Keep `AGENTS.md` as the shared source of project rules for all coding agents.
  Add Claude-specific behavior here only when it should not apply to other
  agents.

## Preferred Claude Roles

- `review`: use for code review, architecture risk checks, security checks, and
  data consistency review.
- `developer`: use for implementing vertical slices while preserving service
  boundaries and transaction rules.
- `tester`: use for test planning, writing tests, running test commands, and
  reporting gaps.

## Claude Workflow Notes

- Before meaningful implementation, inspect the service being changed and name
  the likely transaction boundary.
- For backend changes, prefer a small working slice with tests over broad
  scaffolding.
- When a change affects service boundaries, API contracts, event contracts, or
  infrastructure, explain the trade-off before changing direction.
- Do not store private local preferences here. Put them in `CLAUDE.local.md`,
  which should remain uncommitted.
