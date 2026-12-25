---
name: design-to-figma
description: Use when designing or redesigning a frontend — producing screen designs, choosing a visual direction, writing design tokens, reviewing a UI for generic "AI slop", or exporting a design into Figma. Triggers on /design, "navrhni UI", "design the screens", "make a mockup", "pick a visual direction", and on any work in design/ or the tokens package. Not for implementing an already-approved design in React — that is coding-conventions plus the motion skills.
---

## Overview

This skill produces screen designs that look deliberate, not generated. The repo's API contract supplies the content, a dealt direction supplies the form, and a deterministic gate blocks slop before the hand-off.

**`design/` in git is the source of truth. Figma is a one-way render of it.**

Everything is **per repo**. The template ships examples, not a design system: the token set, the direction and the component vocabulary are the project's own, derived from the project's screens. The only universal rule is that a screen contains no value that is not a token.

Figma MCP is deliberately not wired: on the Figma Starter plan, the read and write tools share a monthly limit of 6 calls. Phase 4 is two manual plugin steps instead, at no cost.

## When to Use

- Designing a new screen, flow or landing page
- Choosing or recording a visual direction or design tokens
- Revising an existing screen, tokens or direction
- Exporting an approved design into Figma
- Reviewing an existing UI for generic patterns

## Two workspaces

The design and the facts rarely live in the same workspace. A frontend in `apps/<fe>` is designed against a contract that `apps/<be>` owns and `packages/<name>-api` publishes.

| | Meaning |
|---|---|
| `<ui>` | where the design output is **written**: the app being designed, or the repo root when shared |
| `<api>` | where the facts are **read**: the workspace(s) with `prisma/schema.prisma` and `docs/decisions/` |

`<api>` may be several workspaces. Take all of them and track which field came from which.

`/design` detects the candidates and **confirms both with the requester before any work starts**, because the subagent that does the work runs isolated and cannot ask. Given the wrong contract, it builds a plausible wrong design and has no way to notice.

A fresh frontend app has no ADRs and no schema. Looking for domain semantics in `<ui>` finds nothing and invites invention, which is the failure this skill exists to prevent. If the frontend app does not exist yet, scaffold its shell first or write to the repo root; `references/brief-from-contract.md` has the resolution procedure and both fallbacks.

## Reference map

| Need | Read |
|---|---|
| Web vs native rules, artifact paths, what is committed | `references/artifacts-and-platforms.md` |
| Phases 0-4 procedure, first run, input routing | `references/phases.md` |
| Landing page pass, revision blast radius | `references/landing-and-revising.md` |

## Before anything runs

```bash
node .claude/skills/design-to-figma/scripts/preflight.mjs
```

It checks the runtime, the tokens package and the project's design files, and prints the exact install command for anything missing. It exits non-zero when a required item is absent, so `/design` stops and asks the requester to install it instead of failing three phases in.

**An app screen needs nothing installed.** There is no external generator: the facts come from the contract, and the form is dealt here by the procedure in `references/directions.md`. The detector and the brand check run straight from `pnpm dlx`; screenshots use the Chromium already on the machine. Only the two Figma plugins are manual; preflight lists them as a reminder.

A marketing page is a different deliverable with its own generator: see `references/landing-page.md`.
The tool inventory and pins are in `references/external-skills.md`.

## Pipeline

Run the phases in order. Every gate blocks the next phase. Phases 1–3 belong in the `design-build` subagent: reading the contract and decision records, dealing three directions and building the screen costs many tokens, which must not land in the main thread.

| # | Phase | Output | Gate |
|---|---|---|---|
| 0 | Ground | `<ui>/design/brief.md` | brief contains zero style adjectives |
| 1 | Direction | `design/DESIGN.md`, the tokens package | tokens written to the tokens package, structure recorded |
| 2 | Build | `<ui>/design/screens/<name>.html` | real data, flex-only, every value a token |
| 3 | Verify | `<ui>/design/reports/<name>.md` | detector findings = 0, or accepted in writing |
| 4 | Project | Figma file | manual, two plugins, variables first |

The phase procedures are in `references/phases.md`. Phase 4 (Figma hand-off) is manual: first tokens to variables via Tokens Studio, then screens via html2figma.

## Scope boundaries

| Concern | Belongs to |
|---|---|
| Turning a brief into a plan and tracked tasks | `plan-project` (runs first) |
| Visual direction, tokens, screen layout | this skill |
| Motion, transitions, scroll animation | phase 5, separate skills |
| React implementation, naming, structure | `coding-conventions` |
| Render performance | `web-performance` / `native-performance` |

## Common Mistakes

| Mistake | Instead |
|---|---|
| Asking user for "modern" or "premium" | ask what would make it wrong; record constraint |
| Passing requester's adjectives through raw | classify them, or drop on record |
| Dropping stated constraint during revision | constraints outlive direction |
| Building screen before tokens written to the tokens package | phase 1 first, always |
| Treating template's token set as schema | derive from brief; template = example |
| Hardcoding value because no token exists | add token, then reference it |
| Building screen N without reading `components.md` | read first, append after |
| Lorem ipsum, `$1,234.00`, "Category 1" | real amounts, dates, names from brief |
| `position: absolute` for layout | flex or grid only |
| Running gate without serving screens | both checks want URL |
| Looping on gate until perfect | two rounds, then report what left |
| Importing into Figma to preview result | gate is phase 3; import is hand-off |
| Re-dealing direction mid-build | repo-wide revision; stop, report cost, main thread asks requester |
| Fixing layer tree inside Figma | fix HTML, re-import as `vN` |
| Running whole pipeline in main thread | dispatch `design-build` |
| Guessing workspaces inside subagent | `/design` confirms first; subagent stops instead |
| Looking for ADRs or schema in frontend app | they live in `<api>`; `<ui>` has none |
| Writing into app not scaffolded yet | scaffold shell, or use repo root |
| Porting native screen's HTML into React Native | drawing surface; read Figma and tokens |
| One `components.md` doing both platforms | shared roles repo-wide, markup per `<ui>` |
| Native screen authored at 1440 | 390, fixed |
| Reaching for animated component libraries | runtime-only, no Figma representation |