# CLAUDE.md — monorepo-template

Durable context for monorepo + every project scaffolded from it. Keep tight, high-signal. Per-app specifics live in each app's own `CLAUDE.md`.

## Stack & tooling

- Package manager: **pnpm** (`workspace:*` for internal deps). Node **>= 22**.
- Build orchestration: **Turborepo** (`turbo.json`). TypeScript.
- Workspaces: `apps/*` (deployables) and `packages/*` (libraries & shared config).
- Shared config consumed as packages, not copied:
  `@lukasbriza/eslint-config`, `@lukasbriza/prettier-config`, `@lukasbriza/ts-config`.
- Versions live in each workspace's `package.json`; check there before using a version-dependent API.
  Mention a version in a `CLAUDE.md` only when it explains a rule.
- Commits: Conventional Commits enforced by commitlint; husky runs `pre-commit`
  (lint-staged) and `commit-msg`.

## Core rule: config is a dependency, not a copy

Shared tooling live in `packages/*`, consumed via `workspace:*`. Do not copy eslint/prettier/tsconfig content into apps — extend shared package. Convention must change → change in shared package, every workspace inherit.

## Adding an app or package — use `turbo gen`

Scaffolding generator-driven from canonical templates in `templates/`:

```
pnpm turbo gen app-next            # Next.js app (+styling)  -> apps/<name>
pnpm turbo gen app-react           # React Router (SSR) app (+styling) -> apps/<name>
pnpm turbo gen app-mobile          # Expo (Expo Router) app  -> apps/<name>
pnpm turbo gen app-nest            # NestJS app (+Prisma)    -> apps/<name>
pnpm turbo gen app-storybook       # Storybook host (+theme) -> apps/storybook
pnpm turbo gen package-tokens      # framework-free tokens   -> packages/<name>
pnpm turbo gen package-api         # shared $api (openapi)   -> packages/<name>
pnpm turbo gen package-theme       # shared theme (+styling) -> packages/<name>   (needs tokens)
pnpm turbo gen package-styles      # shared styles           -> packages/<name>   (needs theme)
pnpm turbo gen package-components  # component library       -> packages/<name>   (needs theme + styles)
```

**Every copy renamed, apps and packages alike.** `templates/*` is pnpm workspace glob, so each template is live workspace under canonical name (`@lukasbriza/components` etc). Copy keeping that name = second workspace with same name: pnpm resolves consumers to template not copy, turbo fails. Package generators therefore prompt for name (default `<repo>-<role>`, e.g. `coffra-components`), refuse name any workspace already uses, and **rewrite copy's workspace dependencies** — in `package.json`, tsconfigs, sources — to whatever those packages actually called here. Each copy records `scaffoldedFrom` in its `package.json` so later generators resolve roles exactly, not guess from name.

**Styling variant: `emotion` | `css-modules`.** Web apps and the theme → styles → components chain come in two flavours, chosen once:

- `emotion` (default) — MUI + Emotion, CSS-in-JS. Client components; Emotion needs an SSR registry (Next) or ejected entries (React Router).
- `css-modules` — CSS Modules + CSS custom properties generated from the tokens (`theme.css`, `base.css`), **Base UI** (`@base-ui/react`, headless) for components. No MUI/Emotion, so pages stay server components and React Router keeps its streaming entries. Variants of a component are `data-*` attributes.

How it is wired:

- Packages: separate templates, `package-theme-css`, `package-styles-css`, `package-components-css` (workspace names `@lukasbriza/theme-css` etc.). Their `scaffoldedFrom` is `package-<role>-css`, which is how a later generator knows the variant. Tokens and api are shared.
- Apps: one template plus an overlay in `templates/variants/<template>/<variant>/` (files laid over the copy + `variant.json`: what to delete, which dependencies to drop or add, text patches for docs). Overlays live outside the workspaces on purpose: they are not complete projects, so lint/tsc of the template must not see them. A patch or removal that no longer matches the template makes the generator fail, so a drifted overlay is noticed.
- `package-theme`, `app-next`, `app-react` ask `styling` (**last prompt**, so `--args` positions of old calls hold). `package-styles` and `package-components` take the variant from the theme package they depend on; `app-storybook` from the theme it wires in (its `config/preview` and tsconfig come from the overlay of that variant).
- **A chain never mixes variants**: pick `theme` of one variant and `styles` of the other, and the generator stops with a message (`validate` for `--args`, the action for the interactive list). A package without `scaffoldedFrom` predates variants and counts as `emotion`.
- Storybook collects stories from every `packages/*/stories`, so in a repo that holds both variants the foreign stories render without their theme. Keep one variant per repo unless you know why not.
- Choose by what the app needs: `css-modules` for server components and static pages, `emotion` when you want MUI's ready-made components.

Shared logic packages (tokens, api) = DRY home for cross-app code: design tokens (used by web theme and mobile theme) and typed `$api` (used by every app via small per-app `lib/api.ts` supplying env baseUrl). Apps using them depend on names those packages got here (`workspace:*`), so scaffold them first.

- `templates/<type>/` holds **canonical, real** project body (single source of truth). Generators copy it into `apps/`/`packages/` and post-process (rename, styling variant, optional Prisma), then optionally run `pnpm install` + `lint:fix`.
- Generators defined in `turbo/generators/config.ts`.
- `templates/*` **are** workspaces (installed for full type-awareness, linting, type-checking; `templates/variants/` holds overlays, not workspaces), but `pnpm dev` / `pnpm build` scope to `--filter="./apps/*" --filter="./packages/*"` so templates never run or build as phantom apps. (Positive filters, not lone `!./templates/*` which selects nothing; escaped double quotes so works on Windows `cmd`.)
- Dependency order: `package-tokens` → `package-theme` → `package-styles` → `package-components` (same order in both variants). Generator with missing prerequisite fails, naming generator to run first; several packages could serve role → asks which. `package-api` no prerequisites but consumed by apps, so scaffold before consumers.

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
- Skills (`.claude/skills/`) fire from their own `description`; details live in each `SKILL.md`, not here: `coding-conventions`, `web-performance`, `native-performance`, `commit-and-pr`, `plan-project`, `deploy-k8s`, `design-to-figma`, `sync-template`, `writing-skills`. The `graphify` skill is installed per machine in `~/.claude/skills/`, not here.
- Subagents (`.claude/agents/`): `reviewer` (read-only diff review), `test-writer` (vitest specs, test files only), `design-build` (design phases 0-3; isolated because a full run costs several hundred thousand tokens). Commands (`.claude/commands/`): `/scaffold`, `/review`, `/design`, `/design-brief`.
- Rules not obvious from a skill:
  - Commits/PRs carry **no AI attribution** (`settings.json` sets `includeCoAuthoredBy: false`).
  - `plan-project` runs in the main thread (it must ask the requester); GitHub is the source of truth.
  - `deploy-k8s` cluster values are defaults; the project's `CLAUDE.md` overrides them.
  - `design/` in git is the source of truth; **Figma is a one-way render**. Figma MCP is deliberately not wired (Starter plan shares a 6-call monthly limit). External generators are pinned, never vendored (`design-to-figma/references/external-skills.md`).

### Routing

- Wide investigation across many files, where only the conclusion matters → dispatch `Explore`.
- Structure and dependency questions → `graphify query` first, then `Explore`.
- Diff review → `/review`. Tests → `test-writer`. Design → `/design`.
- Work that takes a handful of tool calls (a few file reads, a simple search, a few edits) → do it in the main thread. A subagent has to rebuild the context first.
- Agents pin `model:` in their frontmatter (`reviewer`, `test-writer`: `sonnet`). Main-thread model is the user's choice via `/model`.
- Long command output (`pnpm test`, `pnpm build`): filter with `| tail -50`, keep errors only.
- Output style (`.claude/output-styles/quick-scan.md`, selected by `outputStyle` in committed `.claude/settings.json`): short, scannable Czech-first replies with fixed section order (answer → 🔴 needs you → 🟢 done → 🟠 open → 🔵 progress → 🟡 watch out → ⚪ detail). `outputStyle` must match style's `name:` exactly, or Claude Code silently falls back to default. Per-repo `/config` choice lands in `settings.local.json`, overrides this one.
- `.claude/settings.local.json` is **not tracked by git**: it holds `syncClaudeAiSkills`/`syncClaudeAiPlugins: false`, which Claude Code ignores in project `settings.json`, so set them on each machine. Subagents don't receive output styles; style loads at session start (`/clear`).
- Hooks (`.claude/settings.json`, committed): `PreToolUse` guard (`.claude/hooks/guard-generated.mjs`) blocks `Write`/`Edit` into generated/build output (`dist/`, `build/`, `.next/`, `.turbo/`, `coverage/`, `*.tsbuildinfo`, prisma `generated/`, openapi `api.d.ts`). A second `PreToolUse` guard (`.claude/hooks/graph-first.mjs`, tests: `node --test .claude/hooks/graph-first.test.mjs`) denies `Grep` and Bash searches (`grep`, `rg`, `find -name`) until `graphify query|explain|path|affected` ran in the session (15 min window, at most 2 denials per window, off with `GRAPHIFY_GUARD=0`); a search in one file or in non-code files passes. `env` in `settings.json` sets `PYTHONUTF8`/`PYTHONIOENCODING`, so graphify output doesn't crash on Windows (cp1250). Formatting/linting stays at commit time (husky + lint-staged) — no auto-format hook, would desync in-progress `Edit` matches.
- Knowledge graph: `graphifyy` CLI (installed per-machine — `uv tool install graphifyy` or `pip install graphifyy`) builds graph into `graphify-out/` (gitignored, regenerable — never commit). Build via **terminal CLI** (`graphify update .`) or `.husky/post-commit` hook (same command, backgrounded, output in `graphify-out/hook.log`) — both run without agent.
  - **Ask the graph first.** For a question about architecture, relationships or the impact of a change (who calls this, what depends on it, how two parts connect), start with `graphify query "…"`, `graphify explain Node`, `graphify affected Node` or `graphify path A B`; use Grep and Read for exact text and for the files the graph points to. The graph exists even though Read and Glob don't show `graphify-out/` (denied in `.claude/settings.json`). It covers code only and is as fresh as its last build, so read uncommitted changes from the files. A rule in this file alone is walked past in practice, so the `graph-first` hook (see Hooks) enforces it for searches.
  - **Code-only by default.** `.graphifyignore` excludes docs/papers/images, so build is AST-only: no LLM, no API key, **no token cost**. (`.graphifyignore` _replaces_ root `.gitignore` for graphify, so it also re-lists deps/build/**secrets** — keep in sync.)
  - **Never run semantic (doc) extraction through Claude.** No external key → graphify uses _host agent itself_ as LLM — burns Claude session quota summarising every markdown file. Want docs graphed → set `GEMINI_API_KEY` (free tier), run CLI in terminal; never via `/graphify` inside Claude Code, never on Claude quota.
  - **Never read `graphify-out/graph.json` or `graph.html` into context** (≈1 MB each). Query graph instead: `graphify query "…"`, `graphify path A B`, `graphify explain Node`.
- Updates flow into existing projects via `sync-template` skill: template is git remote (`template`), last synced ref recorded in `.claude/.template-ref`, only template's delta on owned paths applied via 3-way merge (never blind overwrite). See `.claude/skills/sync-template`.

## Guardrails

- Never edit generated/build output: `.next/`, `dist/`, `.turbo/`, `*.tsbuildinfo`, `node_modules/`.
- Edit conventions in `templates/` and shared `packages/*`, not scaffolded copies — else changes can't propagate.
- Never commit `.env.local` or other secrets; ship `.env.example` instead.
