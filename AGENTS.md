# AGENTS Governance

This document defines how AI agents collaborate on this repository. It establishes boundaries, responsibilities, and workflows for human-AI cooperation.

## Purpose

AI agents accelerate development by handling scaffolding, configuration, and repetitive tasks. They do not replace human judgment for architecture decisions, security reviews, or product direction.

## First Steps for Agents

Before making any changes, read these documents in order:

1. **[CONTRIBUTING.md](./docs/CONTRIBUTING.md)** — Development workflow, branch strategy, commit conventions, and code standards. This is the primary guide for how work is done in this repository.
2. **Nearest `AGENTS.md`** — If working in a package-specific directory, read the respective `AGENTS.md` for package-specific conventions.

Always follow the conventions in CONTRIBUTING.md unless the nearest AGENTS.md explicitly overrides them.

## Commands

The codebase is a copy of `Labs-de-Games/gameplate` at `8376df17`. Package conventions live in `front/AGENTS.md` (Next.js + Phaser 4) and `back/AGENTS.md` (NestJS + TypeORM). Skills for the Phaser 4 migration, React and Next.js performance, commits, GitHub planning and the release flow are in `.agents/skills/`, and `.claude/skills` links to them. The back end in `back/` came back for the institutional dashboard, epic #267. It serves `/api/v1` behind nginx and stores data in Postgres.

CI runs `typecheck`, `lint`, `build` and `test` on every PR, on GitHub-hosted `ubuntu-latest` runners by default. A PR needs green CI. There is no local check to run before opening it.

Local environment: `cp .env.example .env`, then `make up`. The game opens at http://localhost. See [docs/tecnico/ambiente-local.md](./docs/tecnico/ambiente-local.md) for details.
## Writing

Every issue, comment, PR, and document an agent writes, in the repository or in Drive, follows the [Escrita](./docs/CONTRIBUTING.md#escrita) rules: neutral tone, no em dashes, no parentheses, one idea per sentence, pending decisions in a single section, and nothing that cannot be verified. Definition of Ready items follow [Definition of Ready](./docs/CONTRIBUTING.md#definition-of-ready).

The game is called DesconfIA. Write it with "IA" in capitals in text, and as lowercase `desconfia` in branch names, slugs, packages, images, and other identifiers.

Before posting, reread the body and cut anything a reader does not need to act on.

## Documentation Source

The official documentation lives in Google Drive. The repository is a mirror focused on the codebase and on what matters to DesconfIA as a product. Every new product, design, or planning document is written in Drive first, then mirrored in `docs/` if it affects code or product. Follow [Documentação](./docs/CONTRIBUTING.md#documentação).

## Ownership of the Diff

A PR may only be opened by someone who can review and defend every line of it. If the author cannot explain why a function exists, what happens when a condition is false, or why a given line is there — without opening the file — the PR should not be opened.

This applies identically to hand-written code, AI-generated code, and copied code. Origin is irrelevant; the person opening the PR owns it.

## Never

- Open a PR or push without explicit human confirmation
- Merge anything, except through the [`release`](./.agents/skills/release/SKILL.md) skill after its single confirmation
- Change auth flows or secret handling
- Add a major dependency without approval
- Run destructive database operations
- Add AI attribution to a commit message (no `Co-Authored-By`, no tool references)

## AI Disclosure

AI attribution is banned only in commits. When an agent contributed to a PR or issue, the body opens with this line:

```markdown
> <sub><i>Feito com IA, sob direção e revisão humanas.</i></sub>
```

Nothing else about AI goes in the body.

## Safe Zones vs Ask-First Zones

### Safe Zones — Edit Autonomously

- `/docs/` — Documentation updates

### Ask-First Zones — Stop and Escalate

- `/.github/workflows/` — CI/CD changes affect all deployments
- `/.env.example` — Environment variable changes

## Agent Responsibilities

### What Agents Can Do

| Category | Examples |
|----------|----------|
| **Scaffolding** | Generate boilerplate components, modules, tests |
| **Configuration** | Update Docker, CI/CD, linting configs |
| **Refactoring** | Rename variables, extract functions, simplify code |
| **Documentation** | Update README, add JSDoc, write guides |
| **Automation** | Scripts, Makefile targets, GitHub Actions |
| **Formatting** | Apply lint fixes, organize imports |

### What Agents Cannot Do

| Category | Examples |
|----------|----------|
| **Architecture** | Change project structure, add new services |
| **Security** | Modify auth flows, JWT handling, secrets management |
| **Business Logic** | Implement product features, user workflows |
| **Dependencies** | Add new major dependencies without approval |
| **Destructive Ops** | Database migrations, production data changes |

## Workflow Guidelines

### Branch Strategy

1. Create short-lived branches from `develop`, the default branch. Pull requests target `develop`. A release is a pull request from `develop` to `main`, as described in [VERSIONING.md](./docs/VERSIONING.md). `main` only takes pull requests from `develop` and `hotfix/*`, and the `Branch policy` check enforces it:

   ```bash
   git checkout -b docs/readme-improvements
   git checkout -b chore/update-dependencies
   git checkout -b fix/lint-errors
   ```

2. Keep changes atomic and focused

3. Open PR with clear description of what and why

### Commit Standards

All commits must follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <description>

[optional body]

[optional footer]
```

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`

### Communication

When working with agents:

1. **Be specific** - "Update README" → "Add troubleshooting section for Docker port conflicts"
2. **Provide context** - Reference related issues, PRs, or documentation
3. **Iterate** - Review agent output and provide feedback
4. **Verify** - Test changes before merging

## Security & Compliance

### Secrets Management

- **Never** commit secrets, tokens, or credentials
- Use environment variables (`.env` files, not committed)
- Rotate credentials if accidentally exposed

### Code Quality

- PRs require green CI before merge
- No force pushes to `develop` or `main`

## Escalation Paths

When agents encounter:

| Situation | Action |
|-----------|--------|
| Unclear requirements | Ask human for clarification |
| Security implications | Stop and escalate to human |
| Breaking changes | Flag in PR description |
| Test failures | Attempt fix once, then escalate |
| Conflicting instructions | Ask human to resolve |

## Quality Checks

When working with AI-generated code, always verify:

### Before Committing

- [ ] Code follows existing patterns and conventions
- [ ] No hardcoded values or magic numbers
- [ ] Proper error handling is in place
- [ ] No secrets or credentials in code

### Code Review Checklist

- [ ] Logic is correct and handles edge cases
- [ ] No unnecessary complexity or over-engineering
- [ ] Performance implications considered
- [ ] Security best practices followed
- [ ] Documentation updated if needed

## AI Code Review

When reviewing AI-assisted code:

### What to Look For

1. **Correctness**: Does the code actually solve the problem?
2. **Completeness**: Are all edge cases handled?
3. **Idiomatic**: Does it follow language/framework conventions?
4. **Efficiency**: Are there unnecessary computations or API calls?
5. **Security**: Any injection risks, XSS vulnerabilities, or data leaks?

### Review Process

1. **Read the PR description** - Understand what changed and why
2. **Check the diff** - Look for suspicious patterns or obvious issues
3. **Test locally** - Run the code to verify it works
4. **Ask questions** - If something is unclear, ask the author
5. **Approve or request changes** - Be specific about what needs fixing

### Red Flags

- Large PRs with many unrelated changes
- Code that "looks right" but hasn't been tested
- Missing error handling
- Copy-paste without adaptation
- Generated comments that don't match the code

## References

- [Conventional Commits](https://www.conventionalcommits.org/)
- [CONTRIBUTING.md](./docs/CONTRIBUTING.md) - Development workflow and standards
