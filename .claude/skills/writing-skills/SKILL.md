---
name: writing-skills
description: Use when creating a new skill in .claude/skills/, updating an existing skill, reviewing skill quality, or when asked to document a codebase pattern as a reusable agent instruction. Also covers adding a subagent (.claude/agents/) or a slash command (.claude/commands/) and deciding which of the three a concern belongs in.
---

## Overview

Writing skills is TDD applied to process docs. Start from an observed failure: run the task without the skill, note what goes wrong, then write the smallest skill that fixes it. A skill with no observed failure only costs tokens.

A skill is a `SKILL.md` in `.claude/skills/<skill-name>/SKILL.md` that teaches the agent one area of this **pnpm + Turborepo TypeScript monorepo**. Skills live in-repo, and every project scaffolded from the template inherits them. A skill must not depend on anything that exists in only one project.

---

## When to Use

- Writing a new skill for an undocumented area
- Updating a skill that no longer matches the code
- Reviewing a skill's effectiveness or gaps
- Deciding between a skill, a subagent and a slash command

---

## Which mechanism

| Concern | Mechanism | Lives in |
|---|---|---|
| Durable knowledge agent needs while working | skill | `.claude/skills/<name>/` |
| Role with own context + tool scope | subagent | `.claude/agents/<name>.md` |
| Repeatable workflow invoked on demand | command | `.claude/commands/<name>.md` |
| Deterministic lifecycle automation | hook | `.claude/hooks/` + `settings.json` |
| Always-on project context | `CLAUDE.md` | repo root or workspace root |

A command that needs more than ~40 lines of knowledge is a skill with a thin command in front. A task that burns a lot of context before it has an answer is a subagent. The `/design` → `design-build` → `design-to-figma` trio is the canonical example of all three.

Routing lives in one place: the `### Routing` block of root `CLAUDE.md` plus `model:` in each agent's frontmatter. A skill states routing only when it differs from that default.

---

## Core Pattern: RED-GREEN-REFACTOR

### RED — Establish Baseline Failure

1. Pick a task that the agent handles poorly without guidance
2. Run the task WITHOUT the skill
3. Document the exact failures: wrong patterns, missed conventions, broken rules
4. Note the rationalizations the agent uses to justify shortcuts

Real baseline failures in this monorepo:

- Copies eslint/prettier/tsconfig content into an app instead of extending the shared package
- Deep-imports `@lukasbriza/theme/src/...` instead of the package root
- Hand-patches a scaffolded app for something that belongs in `templates/`
- Derives state with `useEffect` instead of computing it
- Writes `function foo() {}` instead of an arrow-function const
- Edits generated output (`dist/`, prisma `generated/`, openapi `src/schema.ts`)
- Puts logic in a Nest controller instead of a service

### GREEN — Write Minimal Skill

1. Write the smallest skill that addresses the documented failures
2. Re-run the same task WITH the skill
3. Verify that the agent follows the correct pattern
4. If failures persist, expand the skill. Never deploy a broken skill

### REFACTOR — Close Loopholes

1. Test under pressure: complex tasks, time constraints, multiple concerns
2. Watch for new rationalizations and workarounds
3. Add an explicit counter for each workaround
4. Re-test until the skill is reliable

---

## Skill File Structure

```markdown
---
name: kebab-case-name
description: Use when [specific triggering conditions].
---

## Overview
One paragraph: what this skill covers and why it exists.

## When to Use
Bullet list of concrete triggers.

## Core Pattern / Quick Reference
Tables, code blocks, checklists — the main content.

## Common Mistakes
What the agent gets wrong without this skill.
```

Supporting files load only when the skill points at them:

| Subfolder | Use | Example |
|---|---|---|
| `references/` | per-topic detail skill links to | `coding-conventions/references/nestjs.md` |
| `rules/` | one file per atomic rule, indexed by `SKILL.md` | `web-performance/rules/*.md` |
| `scripts/` | executable skill invokes | `sync-template/sync.sh` |

### Frontmatter Rules

| Field | Rule |
|-------|------|
| `name` | Lowercase, hyphens only. Must match folder name. |
| `description` | Starts "Use when...". Max 1024 chars. Describes WHEN to activate, not WHAT skill contains. |

### The Description Is Critical

The `description` decides when the agent loads the skill. A vague description means the skill never activates, or activates at the wrong times.

**Good:** `Use when writing, editing, or reviewing any code in this monorepo — TypeScript,
React/MUI, Next.js, React Native (Expo), or NestJS: components, hooks, routes, modules, types,
state, or naming.`

**Bad:** `Skill about code conventions and how we write things.`

Rules:

- Start with "Use when..."
- List concrete triggers: file globs, framework names, workflow steps, command names
- Say what the skill is **not** for when a neighbouring skill owns that ground
- Never summarize the workflow; state only the activation conditions

---

## Content Guidelines

### What to Include

- **File paths and directory structure**, as globs that hold in any scaffolded project
- **Code patterns** with real examples from this monorepo (not generic React/TS)
- **Checklists** for multi-step workflows
- **Tables** for quick reference (conventions, types, destinations)
- **Rules and constraints** that the agent can't derive from code alone
- **Common mistakes** specific to the area

### What NOT to Include

- Generic TypeScript/React advice, because the agent knows it
- Rules already in `CLAUDE.md` or enforced by `@lukasbriza/eslint-config`; cross-reference them instead
- Long narrative — prefer tables, code blocks, bullets
- Outdated patterns; verify against the current code first
- Information the agent can discover by reading a file
- Paths into a specific scaffolded project or another repo
  (`<repo>/apps/<app>/...`). Template skills ship to every project, and those files don't exist there. Inline the content in the skill or its `references/` instead

---

## Anti-Patterns

| Anti-Pattern | Why It Fails |
|---|---|
| Narrative examples tied to sessions | Stale immediately, wastes tokens |
| Descriptions summarizing workflow | Loads at wrong times or never |
| Duplicating `CLAUDE.md` rules | Conflicts when one place updated |
| Generic code examples | Agent ignores — use real project patterns |
| Deploying untested skills | No evidence skill changes behavior |
| Skills over 400 lines | Token waste — split or trim |
| Folder with `references/` but no `SKILL.md` | Loads nothing; dead weight, not skill |

---

## Token Efficiency

`SKILL.md` loads whenever the skill fires. Every word competes with the actual task.

- Keep in `SKILL.md` only what every run of the skill needs; move the rest to `references/` or `rules/`
- Max **400 lines** per `SKILL.md` — push detail into `references/` or `rules/`
- Tables over prose for reference data
- Cross-reference other skills (`see skill: coding-conventions`) instead of repeating
- Compress code examples to the minimum that shows the pattern

---

## Existing Skills — Check Before Creating

| Skill | Area |
|-------|------|
| `coding-conventions` | TypeScript, React/MUI, Next, Expo, Nest conventions; `references/<framework>.md` |
| `web-performance` | React/Next/RSC/bundle/JS performance rules |
| `native-performance` | Expo/React Native performance rules |
| `commit-and-pr` | Conventional Commits passing commitlint, PR shape |
| `plan-project` | Brief → scoped plan → tasks as GitHub issues |
| `deploy-k8s` | Helm chart, release workflow, Infisical, ArgoCD hand-off |
| `design-to-figma` | Visual direction, design tokens, screens, Figma handoff |
| `sync-template` | Pull template deltas into scaffolded project |
| `writing-skills` | Create + maintain skills |

Subagents: `reviewer` (read-only diff review), `test-writer` (vitest specs),
`design-build` (design phases 0–3).
Commands: `/scaffold`, `/review`, `/design`, `/design-brief`.

Before you write a new skill, check whether the topic fits an existing one. Extending a skill beats adding an overlapping one.

---

## Quality Checklist

Before you deploy, verify:

- [ ] **RED tested:** the baseline failure is documented without the skill
- [ ] **GREEN tested:** the skill fixes the failure
- [ ] **REFACTOR tested:** loopholes are closed under pressure
- [ ] `name` matches the folder name
- [ ] `description` starts with "Use when..." and lists concrete triggers
- [ ] No duplication with `CLAUDE.md` or `@lukasbriza/eslint-config`
- [ ] No overlap with another skill (cross-reference instead)
- [ ] Paths are globs that hold in any scaffolded project, not one repo's layout
- [ ] Code examples match the current monorepo patterns
- [ ] Concise — tables + code blocks over prose
- [ ] `SKILL.md` is under 400 lines
- [ ] The skill is in the inventory table above and in the AI workflow section of `CLAUDE.md`