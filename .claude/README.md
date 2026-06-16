# Claude Project Configuration

This directory contains Claude Code project-level configuration.

## Structure

- `agents/` - project subagents that can be invoked by role.
- `skills/` - reusable Claude skills for repeated project workflows.

## Available Agents

- `review` - reviews code, architecture boundaries, security, and consistency.
- `developer` - implements backend vertical slices within the chosen
  architecture.
- `tester` - designs and runs focused tests for Python services.

## Available Skills

- `backend-review` - review checklist for this complaint-management backend.
- `backend-development` - implementation workflow for FastAPI services.
- `backend-testing` - test workflow for service-local Python tests.

Keep shared project rules in `AGENTS.md`. Keep Claude-specific startup guidance
in the root `CLAUDE.md`.
