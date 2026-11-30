# CLAUDE.md — monorepo-template

Durable context for monorepo + every project scaffolded from it. Keep tight, high-signal. Per-app specifics live in each app's own `CLAUDE.md`.

## Stack & tooling

- Package manager: **pnpm** (`workspace:*` for internal deps). Node **>= 22**.
- Build orchestration: **Turborepo** (`turbo.json`). TypeScript 5.5.
- Workspaces: `apps/*` (deployables) and `packages/*` (libraries & shared config).
- Shared config consumed as packages, not copied:
  `@lukasbriza/eslint-config`, `@lukasbriza/prettier-config`, `@lukasbriza/ts-config`.
- Commits: Conventional Commits enforced by commitlint; husky runs `pre-commit`
  (lint-staged) and `commit-msg`.

## Core rule: config is a dependency, not a copy

Shared tooling live in `packages/*`, consumed via `workspace:*`. Do not copy eslint/prettier/tsconfig content into apps — extend shared package. Convention must change → change in shared package, every workspace inherit.

## Adding an app or package — use `turbo gen`

Scaffolding generator-driven from canonical templates in `templates/`:

```
pnpm turbo gen app-next            # Next.js app             -> apps/<name>
pnpm turbo gen app-react           # React Router (SSR) app  -> apps/<name>
pnpm turbo gen app-mobile          # Expo (Expo Router) app  -> apps/<name>
pnpm turbo gen app-nest            # NestJS app (+Prisma 7)  -> apps/<name>
pnpm turbo gen app-storybook       # Storybook host (+theme) -> apps/storybook
pnpm turbo gen package-tokens      # framework-free tokens   -> packages/<name>
pnpm turbo gen package-api         # shared $api (openapi)   -> packages/<name>
pnpm turbo gen package-theme       # shared MUI theme        -> packages/<name>   (needs tokens)
pnpm turbo gen package-styles      # styled helpers          -> packages/<name>   (needs theme)
pnpm turbo gen package-components  # component library       -> packages/<name>   (needs theme + styles)
```

**Every copy renamed, apps and packages alike.** `templates/*` is pnpm workspace glob, so each template is live workspace under canonical name (`@lukasbriza/components` etc). Copy keeping that name = second workspace with same name: pnpm resolves consumers to template not copy, turbo fails. Package generators therefore prompt for name (default `<repo>-<role>`, e.g. `coffra-components`), refuse name any workspace already uses, and **rewrite copy's workspace dependencies** — in `package.json`, tsconfigs, sources — to whatever those packages actually called here. Each copy records `scaffoldedFrom` in its `package.json` so later generators resolve roles exactly, not guess from name.

Shared logic packages (tokens, api) = DRY home for cross-app code: design tokens (used by web theme and mobile theme) and typed `$api` (used by every app via small per-app `lib/api.ts` supplying env baseUrl). Apps using them depend on names those packages got here (`workspace:*`), so scaffold them first.

- `templates/<type>/` holds **canonical, real** project body (single source of truth). Generators copy it into `apps/`/`packages/` and post-process (rename, optional variants, drop per-workspace `CLAUDE.md`), then optionally run `pnpm install` + `lint:fix`.
- Generators defined in `turbo/generators/config.ts`.
- `templates/*` **are** workspaces (installed for full type-awareness, linting, type-checking), but `pnpm dev` / `pnpm build` scope to `--filter="./apps/*" --filter="./packages/*"` so templates never run or build as phantom apps. (Positive filters, not lone `!./templates/*` which selects nothing; escaped double quotes so works on Windows `cmd`.)
- Dependency order: `package-tokens` → `package-theme` → `package-styles` → `package-components`. Generator with missing prerequisite fails, naming generator to run first; several packages could serve role → asks which. `package-api` no prerequisites but consumed by apps, so scaffold before consumers.

Scaffolding fully generator-based (legacy `packages/cli` removed).

## Common tasks

```
pnpm dev        # turbo dev (persistent)
pnpm build      # turbo build
pnpm lint       # turbo lint        | pnpm lint:fix
pnpm ts         # turbo typecheck
pnpm test       # turbo test
pnpm format     # prettier write
```

## AI workflow

- Reusable AI capabilities live in `.claude/` (skills, agents, commands, hooks), distributed **in-repo**: committed here, inherited by scaffolded projects.
- Skills (`.claude/skills/`) fire from their own `description`; details live in each `SKILL.md`, not here: `coding-conventions`, `web-performance`, `native-performance`, `commit-and-pr`, `plan-project`, `deploy-k8s`, `design-to-figma`, `sync-template`, `writing-skills`, `graphify`.
- Subagents (`.claude/agents/`): `reviewer` (read-only diff review), `test-writer` (vitest specs, test files only), `design-build` (design phases 0-3; isolated because a full run costs several hundred thousand tokens). Commands (`.claude/commands/`): `/scaffold`, `/review`, `/design`, `/design-brief`.
- Rules not obvious from a skill:
  - Commits/PRs carry **no AI attribution** (`settings.json` sets `includeCoAuthoredBy: false`).
  - `plan-project` runs in the main thread (it must ask the requester); GitHub is the source of truth.
  - `deploy-k8s` cluster values are defaults; the project's `CLAUDE.md` overrides them.
  - `design/` in git is the source of truth; **Figma is a one-way render**. Figma MCP is deliberately not wired (Starter plan shares a 6-call monthly limit). External generators are pinned, never vendored (`design-to-figma/references/external-skills.md`).

### Routing

- Search across more than 3 files → dispatch `Explore`. Do not read files in the main thread for that.
- Structure and dependency questions → `graphify query` first, then `Explore`.
- Diff review → `/review`. Tests → `test-writer`. Design → `/design`.
- Main thread: planning, decisions, edits. Delegate data gathering and reading.
- Agents pin `model:` in their frontmatter (`reviewer`, `test-writer`: `sonnet`). Main-thread model is the user's choice via `/model`.
- Long command output (`pnpm test`, `pnpm build`): filter with `| tail -50`, keep errors only.
- Output style (`.claude/output-styles/quick-scan.md`, selected by `outputStyle` in committed `.claude/settings.json`): short, scannable Czech-first replies with fixed section order (answer → 🔴 needs you → 🟢 done → 🟠 open → 🔵 progress → 🟡 watch out → ⚪ detail). `outputStyle` must match style's `name:` exactly, or Claude Code silently falls back to default. Per-repo `/config` choice lands in committed `settings.local.json`, overrides this one.
- `.claude/settings.local.json` is **committed** (not gitignored): it holds `syncClaudeAiSkills`/`syncClaudeAiPlugins: false`, which Claude Code ignores in project `settings.json`. Anything Claude Code writes there (permission allows, `/config` choices) gets committed too — review before commit. Subagents don't receive output styles; style loads at session start (`/clear`).
- Hooks (`.claude/settings.json`, committed): `PreToolUse` guard (`.claude/hooks/guard-generated.mjs`) blocks `Write`/`Edit` into generated/build output (`dist/`, `build/`, `.next/`, `.turbo/`, `coverage/`, `*.tsbuildinfo`, prisma `generated/`, openapi `api.d.ts`). Formatting/linting stays at commit time (husky + lint-staged) — no auto-format hook, would desync in-progress `Edit` matches.
- Knowledge graph: `graphifyy` CLI (installed per-machine — `pip install graphifyy`) builds graph into `graphify-out/` (gitignored, regenerable — never commit). Build via **terminal CLI** (`graphify .`) or `.husky/post-commit` hook (`graphify . --update --code-only`, backgrounded) — both run without agent.
  - **Code-only by default.** `.graphifyignore` excludes docs/papers/images, so build is AST-only: no LLM, no API key, **no token cost**. (`.graphifyignore` _replaces_ root `.gitignore` for graphify, so it also re-lists deps/build/**secrets** — keep in sync.)
  - **Never run semantic (doc) extraction through Claude.** No external key → graphify uses _host agent itself_ as LLM — burns Claude session quota summarising every markdown file. Want docs graphed → set `GEMINI_API_KEY` (free tier), run CLI in terminal; never via `/graphify` inside Claude Code, never on Claude quota.
  - **Never read `graphify-out/graph.json` or `graph.html` into context** (�1 MB each). Query graph instead: `graphify query "…"`, `graphify path A B`, `graphify explain Node`.
- Updates flow into existing projects via `sync-template` skill: template is git remote (`template`), last synced ref recorded in `.claude/.template-ref`, only template's delta on owned paths applied via 3-way merge (never blind overwrite). See `.claude/skills/sync-template`.

## Guardrails

- Never edit generated/build output: `.next/`, `dist/`, `.turbo/`, `*.tsbuildinfo`, `node_modules/`.
- Edit conventions in `templates/` and shared `packages/*`, not scaffolded copies — else changes can't propagate.
- Never commit `.env.local` or other secrets; ship `.env.example` instead.
