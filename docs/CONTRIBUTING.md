# Development Guide

This document describes the internal development workflow for team members working on this project.

For AI agent collaboration guidelines, see [AGENTS.md](../AGENTS.md).

## Table of Contents

- [Development Workflow](#development-workflow)
  - [1. Branch Creation](#1-branch-creation)
  - [2. Making Changes](#2-making-changes)
  - [3. Commit Messages](#3-commit-messages)
  - [4. Pull Request Process](#4-pull-request-process)
  - [5. Post-Merge](#5-post-merge)
- [Working with Issues](#working-with-issues)
- [Definition of Done](#definition-of-done)
- [Rejection Triggers](#rejection-triggers)
- [Questions?](#questions)

## Development Workflow

### 1. Branch Creation

Create short-lived branches from `main` using descriptive names:

```bash
# Feature branch
git checkout -b feat/42-user-authentication

# Bug fix branch
git checkout -b fix/login-error-handling

# Documentation branch
git checkout -b docs/api-endpoints

# Chore/maintenance branch
git checkout -b chore/update-dependencies
```

Branch naming conventions:

- `feat/<id>-<description>` — New features
- `fix/<id>-<description>` — Bug fixes
- `docs/<description>` — Documentation updates
- `chore/<description>` — Maintenance tasks
- `refactor/<description>` — Code refactoring

### 2. Making Changes

- Keep changes atomic and focused on a single concern
- Follow existing code style and patterns
- Run linting and tests before committing

### 3. Commit Messages

All commits must follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <description>

[optional body]

[optional footer]
```

**Types:**

- `feat` — New feature
- `fix` — Bug fix
- `docs` — Documentation changes
- `style` — Code style changes (formatting, semicolons, etc.)
- `refactor` — Code refactoring
- `test` — Adding or updating tests
- `chore` — Maintenance tasks

**Scopes:**

- `docs` — Documentation changes
- `ci` — CI/CD changes

**Examples:**

```
docs(readme): update environment setup instructions
chore(ci): add test coverage reporting
```

### 4. Pull Request Process

1. Rebase onto `main` before requesting review, since other PRs may land while yours is open
2. Push your branch to the remote
3. Open a Pull Request to `main`. The body must include:
   - A `## Why` section explaining the problem that existed before
   - `Closes #N` for the issue it resolves (also accepts `Fixes`/`Resolves`; use `Related to #N` to link without closing)
4. Ensure CI checks pass (lint, build, test)
5. Request review from team members
6. Address feedback and update PR
7. Merge using "Squash and merge" or "Rebase and merge"

### 5. Post-Merge

- Delete your branch after merging
- Verify deployment succeeds
- Monitor for any issues

## Working with Issues

- Search existing issues before opening a new one
- Pick the template that matches the type of work — the label is set automatically (Task/Epic/Spike also set GitHub's native Issue Type). Titles have no prefix; use GitHub's Type and Label fields instead of tagging the title
- Acceptance criteria are mandatory and must be verifiable (e.g. "markers appear in order 1 to 5 with the full location name", not "UI is better")
- Title states what changes, not just the area touched
- Replace the template's placeholder issue links (`issue #1`, `issue #2`) — leave them out if there's nothing to link yet
- A task that's part of larger work should be a sub-issue of it, not a standalone issue

## Definition of Done

- Implementation complete
- Tests passing, new tests for new behavior
- Review approved
- If the change is visible/visual: a demo (video or before/after screenshots) is in the PR, and design/product sign-off if applicable
- Documentation updated when documented behavior changed
- PR merged, branch deleted

Merged code with stale documentation is not done.

## Rejection Triggers

- Large PR mixing unrelated changes
- Code that looks right but was never executed
- Missing error handling on a path that can fail
- Copy-paste without adaptation
- Generated comments that don't match the code
- Missing `Closes #N` when an issue exists

## Questions?

Reach out to the team lead or check the [AGENTS.md](../AGENTS.md) for AI agent collaboration guidelines.
