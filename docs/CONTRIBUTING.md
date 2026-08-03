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

1. Push your branch to the remote
2. Open a Pull Request to `main`
3. Ensure CI checks pass (lint, build, test)
4. Request review from team members
5. Address feedback and update PR
6. Merge using "Squash and merge" or "Rebase and merge"

### 5. Post-Merge

- Delete your branch after merging
- Verify deployment succeeds
- Monitor for any issues

## Questions?

Reach out to the team lead or check the [AGENTS.md](../AGENTS.md) for AI agent collaboration guidelines.
