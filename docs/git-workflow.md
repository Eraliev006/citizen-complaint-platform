# Git Workflow

This project uses branch-based development and Conventional Commits.

## Should `AGENTS.md` Be Committed?

Yes. `AGENTS.md` should be committed because it contains project-level rules for
agents and contributors.

Do not put private prompts, tokens, credentials, real `.env` values, or personal
notes in `AGENTS.md`.

## Branches

Work should happen in separate branches.

Recommended branch format:

```text
<type>/<short-description>
```

Examples:

```text
feat/auth-service
feat/complaint-creation-flow
feat/ai-analysis-worker
fix/otp-expiration
chore/docker-compose
docs/git-workflow
refactor/auth-uow
```

Use `main` as the stable branch. Do not commit feature work directly to `main`
unless the project owner explicitly decides to do so for a small setup change.

## Commit Messages

Use Conventional Commits:

```text
<type>: <short imperative description>
```

Examples:

```text
feat: add auth service skeleton
fix: validate expired otp codes
refactor: move token creation to auth service
docs: describe git workflow
test: add otp verification tests
chore: configure docker compose infrastructure
ci: add backend test workflow
perf: optimize complaint list query
```

Allowed types:

- `feat` - new feature or business capability.
- `fix` - bug fix.
- `refactor` - code change without behavior change.
- `docs` - documentation only.
- `test` - tests only.
- `chore` - tooling, configuration, dependencies, infrastructure.
- `ci` - CI/CD changes.
- `perf` - performance improvements.

Avoid misspelled types such as `chrore` and `refactore`.

## Pull Requests

Each feature branch should be merged through a pull request when possible.

A pull request should explain:

- what changed;
- why it changed;
- how it was tested;
- known risks or limitations.

Before opening a pull request:

```bash
git status
```

Then run relevant checks for the touched service.

## Recommended Flow

```bash
git checkout main
git pull
git checkout -b feat/auth-service

# make changes

git status
git add .
git commit -m "feat: add auth service skeleton"
git push -u origin feat/auth-service
```

Then create a pull request on GitHub.
