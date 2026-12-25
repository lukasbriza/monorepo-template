---
name: commit-and-pr
description: Use when committing changes or opening a pull request in this monorepo — writing a commit message, staging and committing, or creating a PR. Ensures messages pass the Conventional Commits commit-msg hook (@commitlint/config-conventional) and PRs follow a consistent shape. Trigger on "commit this", "commit and push", "open a PR", "create a pull request".
---

## Overview

The husky `commit-msg` hook validates commits via `@commitlint/config-conventional`, and `pre-commit` runs `lint-staged`. Write the message right the first time so that the hook passes. Never bypass the hooks with `--no-verify`.

## When to Use

- Finished work is ready for one or more commits
- A commit message must pass commitlint
- Opening a PR for a branch

## Commit procedure

1. Run `git status` and `git diff` so that you know exactly what changed. Don't stage blindly.
2. Group the changes into **logical commits** (one concern each). Split unrelated changes.
3. Stage (`git add <paths>`), then commit. `pre-commit` (lint-staged) auto-fixes staged files. If it modifies files, stage them again and commit again.
4. Never sweep in unrelated changes with `git add .`. Never commit `.env*` or secrets.
5. **Never** skip hooks with `--no-verify`. When a hook fails, fix the cause.

> **No AI attribution.** Commit as the user: never add `Co-Authored-By: Claude`, a "Generated with Claude Code" footer, or any mention of AI to the message. (`.claude/settings.json` sets `includeCoAuthoredBy: false`, but follow this rule in every client.)

## Message format (Conventional Commits)

`type(scope)?: subject`, where the scope is optional. An optional body or footer follows after a blank line.

| Rule (enforced) | Requirement |
|---|---|
| type | one of table below, lower-case |
| subject | present, **lower-case start**, imperative, **no trailing period** |
| header | `type(scope): subject` ≤ **100 chars** |
| body / footer | separated from header by **blank line** |
| breaking change | footer `BREAKING CHANGE: …`, or `type!:` in header |

| type | use for |
|---|---|
| `feat` | new user-facing capability |
| `fix` | bug fix |
| `refactor` | code change, not feat or fix |
| `perf` | performance improvement |
| `docs` | docs / comments / CLAUDE.md / README |
| `test` | add or fix tests |
| `build` | build system, deps, turbo/tsconfig |
| `ci` | CI config |
| `chore` | tooling, scaffolding, template/`.claude` upkeep |
| `style` | formatting only (no logic) |
| `revert` | revert prior commit |

The scope is a workspace or an area: `feat(app-nest): …`, `chore(templates): …`, `fix(eslint-config): …`. Keep it short and lower-case.

```
feat(app-next): add locale switcher to header

Reads the active locale from next-international and links to the same
route under each configured locale.
```

## Pull request procedure

1. Push the branch (`git push -u origin <branch>`).
2. Open the PR with `gh` **if it is available** (`gh pr create`). Check `gh --version` first; don't assume it is installed. Without it, print the title and body for the user to paste.
3. **Title**: Conventional Commits style, same rules as the commit header (it becomes the squash subject).
4. **Body**: keep it short:

```
## What
<one or two sentences: what changed and why>

## How to verify
<commands / steps a reviewer runs: pnpm build, pnpm test, manual check>

## Notes
<risks, follow-ups, breaking changes — omit if none>
```

5. Write the PR title and body **as the user**, with no Claude or AI attribution in the title, body or trailers.
6. Suggest the `reviewer` subagent (`/review`) before opening the PR.

## Common Mistakes

| Mistake | Instead |
|---|---|
| `Fix: Bug` / `Fixed bug.` | `fix: correct …` (lower type, lower subject, no period) |
| Header > 100 chars | shorten; detail to body |
| One commit mixing feat + refactor + docs | separate commits |
| `git commit --no-verify` | fix what hook flags |
| `git add .` then commit | stage explicit paths |
| PR title in sentence case | Conventional-Commits header |
| `Co-Authored-By: Claude` / "Generated with Claude Code" | omit — commit/PR as user |