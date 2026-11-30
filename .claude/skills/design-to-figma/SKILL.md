---
name: design-to-figma
description: Use when designing or redesigning a frontend — producing screen designs, choosing a visual direction, writing design tokens, reviewing a UI for generic "AI slop", or exporting a design into Figma. Triggers on /design, "navrhni UI", "design the screens", "make a mockup", "pick a visual direction", and on any work in design/ or the tokens package. Not for implementing an already-approved design in React — that is coding-conventions plus the motion skills.
---

## Overview

Produces screen designs that read deliberate, not generated. Repo's API contract supplies content, dealt direction supplies form, deterministic gate blocks slop before handoff.

**`design/` in git = source of truth. Figma = one-way render of it.**

Everything **per repo**. Template ships examples, not design system: token set, direction, component vocabulary are project's own, derived from project's screens. Only universal rule: screen contains no value that is not token.

Figma MCP deliberately not wired: on Figma Starter plan read and write tools share 6-call monthly limit. Phase 4 = two manual plugin steps instead, no cost.

## When to Use

- Designing new screen, flow, or landing page
- Choosing or recording visual direction or design tokens
- Revising existing screen, tokens, or direction
- Exporting approved design into Figma
- Reviewing existing UI for generic patterns

## Two workspaces

Design and facts rarely live in same workspace. Frontend in `apps/<fe>` designed against contract owned by `apps/<be>`, published by `packages/<name>-api`.

| | Meaning |
|---|---|
| `<ui>` | where design output **written** — app being designed, or repo root when shared |
| `<api>` | where facts **read** — workspace(s) with `prisma/schema.prisma` and `docs/decisions/` |

`<api>` may be several workspaces. Take all, track which field came from which.

`/design` detects candidates and **confirms both with requester before any work starts** — subagent doing work runs isolated, cannot ask. Given wrong contract, builds plausible wrong design, no way to notice.

Fresh frontend app has no ADRs, no schema. Looking for domain semantics in `<ui>` finds nothing, invites invention — the failure this skill exists to prevent. If frontend app not exist yet, scaffold shell first or write to repo root — `references/brief-from-contract.md` has resolution procedure and both fallbacks.

### Web and native

Both platforms run whole pipeline. Differ: width, and what HTML *for*.

| | Web `<ui>` | Native `<ui>` |
|---|---|---|
| Authored at | 1440, responsive down | 390, fixed |
| The HTML is | the implementation's source | **a drawing surface, thrown away** |
| Imported to Figma | yes | yes |

Native target: HTML exists only to produce correct Figma frames in same file, same tokens, same components. **Never implementation input.** React Native has no CSS, no grid, no hover; porting files gives something that compiles and is wrong. Every native screen file carries banner saying so — see `references/figma-authoring.md`.

Direction, palette, component vocabulary shared. Scales not: native type scale unitless, spacing must clear touch target. Record both in `design/DESIGN.md` under platform sections; see `references/design-record.md`.

Design densest screen on narrower platform first. Dense desktop table not survive translation to 390; reverse only relaxation.

## Where design artifacts live

Output scoped same way `plan-project` scopes plan.

| Artifact | Scope | Path |
|---|---|---|
| `brief.md` | the app being designed | `<ui>/design/brief.md` |
| `components.md` — shared vocabulary: roles, states, tokens | repo-wide | `design/components.md` |
| `components.md` — how this platform realises them | the app being designed | `<ui>/design/components.md` |
| `screens/<name>.html` | same | `<ui>/design/screens/` |
| `reports/<name>.md` | same | `<ui>/design/reports/` |
| `DESIGN.md` — direction, shared core, per-platform sections | repo-wide | `design/DESIGN.md` |
| `tokens.config.json` — exports → DTCG mapping | repo-wide | `design/tokens.config.json` |
| `tokens/*.json` — generated | repo-wide | `design/tokens/` |
| `landing/index.html` — the marketing page, if any | the app being designed | `<ui>/design/landing/` |

Write every document in requester's language, link plan and GitHub issue at top. Create missing folders.

### What is committed

Unlike `plan-project` (plans gitignored), most output here **committed**. Deliberate: Starter-plan Figma file trims version history after month, so git must be archive. Plan = scaffolding for issues living in GitHub; screen = source both Figma file and React implementation derive from.

| Path | Committed | Why |
|---|---|---|
| `design/DESIGN.md` | yes | a decision of record, like an ADR |
| `design/tokens.config.json` | yes | hand-maintained, and the generator needs it |
| `<ui>/design/brief.md` | yes | the data and key questions are judgement, not pure extraction |
| `design/components.md` | yes | the shared vocabulary every platform conforms to |
| `<ui>/design/components.md` | yes | this platform's markup for that vocabulary |
| `<ui>/design/screens/*.html` | yes | the deliverable's source; Figma is only a render |
| `<ui>/design/reports/*.md` | yes | records which findings were accepted on purpose |
| `<ui>/design/reports/**/*.png` | no | screenshots, regenerable |
| `design/tokens/*.json` | no | generated from the tokens package |

## Before anything runs

```bash
node .claude/skills/design-to-figma/scripts/preflight.mjs
```

Checks runtime, tokens package, project design files; prints exact install command for anything missing. Exits non-zero when required item absent, so `/design` stops and asks requester to install instead of failing three phases in.

**App screen needs nothing installed.** No external generator: facts from contract, form dealt here by procedure in `references/directions.md`. Detector and brand check run straight from `pnpm dlx`; screenshots use Chromium already on machine. Only two Figma plugins manual; preflight lists them as reminder.

Marketing page = different deliverable, own generator — `references/landing-page.md`.
Tool inventory and pins: `references/external-skills.md`.

## Pipeline

Run in order. Every gate blocks next phase. Phases 1–3 belong in `design-build` subagent — reading contract and decision records, dealing three directions, building screen costs many tokens; must not land in main thread.

| # | Phase | Output | Gate |
|---|---|---|---|
| 0 | Ground | `<ui>/design/brief.md` | brief contains zero style adjectives |
| 1 | Direction | `design/DESIGN.md`, the tokens package | tokens committed, structure recorded |
| 2 | Build | `<ui>/design/screens/<name>.html` | real data, flex-only, every value a token |
| 3 | Verify | `<ui>/design/reports/<name>.md` | detector findings = 0, or accepted in writing |
| 4 | Project | Figma file | manual, two plugins, variables first |

### Driving it: your input, and the first run

Own idea, constraints, key question arrive as free text on `/design` line — or via `/design-brief` interview, question set in `references/discovery.md`. Either way land in one of three places, different weight:

| Kind | Destination | Binding? |
|---|---|---|
| Purpose — what the output is for, who judges it | `design/DESIGN.md` → Purpose | shapes the direction |
| Constraint — rules something out, checkable | `design/DESIGN.md` → Requester's constraints | **yes — a violation is a gate finding** |
| Content intent — what a screen is for | `<ui>/design/brief.md` → key question | overrides the derived one |

First run differs from rest; wrong = expensive: don't settle direction alone for single screen, pick hardest screen first, spend one-screen window deliberately — direction change still cheap then.

Both in full: `references/workflow.md`.

### Phase 0 — Ground

Resolve `<ui>` and `<api>` first. Then extract facts: published contract in `packages/*-api`, Prisma schema and decision records in `<api>`, plan from `<ui>` or `<api>`. Invent nothing, don't ask user for style words.
Procedure and extraction order: `references/brief-from-contract.md`.

### Phase 1 — Direction

Once per repo, not per screen. Skip to phase 2 when `design/DESIGN.md` exists — read it, conform. Changing later = revision with blast radius; see below.

1. If user supplied reference URLs, run extractor per URL. Raw material only — never ship extracted system as design.
2. Deal three candidate directions, pick one, derive idea sentence from brief facts. Must differ structurally, not by shade — procedure and axes in `references/directions.md`. Record two rejected ones and why, so choice not re-litigated at screen four.
3. **Derive token set from brief, not from list.** Screens say how many text levels, surfaces, which states app needs. If tokens package missing, scaffold from template then reshape — template = starting example, not schema to conform to.
4. Write `design/DESIGN.md` from skeleton in `references/design-record.md` — keep platform sections even with one platform. Record token structure there, map it in `design/tokens.config.json` so `scripts/tokens-to-dtcg.mjs` can project it. Project scaffolded from template usually renamed packages to avoid workspace-name collisions, so set `entry` explicitly, don't trust default. See `references/tokens-contract.md`.

### Phase 2 — Build

One static HTML file per screen. Web: **desktop-first at 1440, responsive down**. Native: **fixed 390, with the throwaway banner**. Every value from brief — never lorem, never placeholder amount.

**Read both component files before writing markup, append to both after.**
`design/components.md` holds shared vocabulary — role, states, tokens.
`<ui>/design/components.md` holds how this platform realises it. Split lets web card and native card be same component without pretending same markup; stops screen three inventing third card style that passes token gate yet looks unrelated to screen one.

Authoring rules not stylistic preference: decide whether Figma import gives Auto Layout or pile of absolute frames. Read `references/figma-authoring.md`.

### Phase 3 — Verify

Brand check and inspector both want URL, so screens must be served.

```bash
python3 -m http.server 4321 -d <ui>/design/screens >/dev/null 2>&1 &
SERVER=$!
trap 'kill $SERVER 2>/dev/null' EXIT

pnpm dlx designlang verify-ui localhost:4321/<name>.html --brand design/DESIGN.md
```

Use `python3 -m http.server`, not `pnpm dlx serve`. Two tested reasons: `serve` answers `301` on `/<name>.html` and redirects to extensionless path, and `kill $SERVER` kills only `pnpm dlx` wrapper, so real server keeps port and next run reads stale page. If must use `serve`, start with `setsid`, tear down with `kill -- -$SERVER`, drop `.html` from URL.

Screenshots own, no dependency — Chrome's `--screenshot` flag does it:

```bash
node .claude/skills/design-to-figma/scripts/shoot.mjs <ui>/design/screens/<name>.html
```

Writes `<name>-1440.png`, `-768.png`, `-390.png` into `<ui>/design/reports/<name>/`, so report self-contained. `--widths` and `--height` override defaults.

Deterministic detector needs no server, no install. Reads file; **exit code is the gate**:

```bash
pnpm dlx impeccable detect <ui>/design/screens/<name>.html --json 2>/dev/null > detect.json
# 0 = clean, non-zero = findings. pnpm's progress goes to stderr, so the JSON stays parseable.
```

Covers WCAG AA contrast, so no separate contrast check.

**Never read its status through pipe.** `detect … | head` returns `head`'s exit code, always 0 — page with every warning then looks clean. Redirect first, read `$?`, then look at JSON.

Write findings, scores, screenshot paths to `<ui>/design/reports/<name>.md`. Fix and re-run **at most twice**; then report what left, not loop on pass costing many tokens each time. Finding kept on purpose recorded with reason, never silently suppressed.

**Never hand failing page to phase 4.** Repairing layer tree in Figma costs far more than repairing HTML that produced it.

### Phase 4 — Project to Figma

Manual, this order. Variables must exist before layers bind to them.

1. Tokens → Figma variables, via Tokens Studio. `references/tokens-contract.md`.
2. Screens → layers: set browser window to screen's authored width — 1440 web, 390 native — drop `<ui>/design/screens/<name>.html` into html2figma plugin.
3. Promote each entry in `components.md` to Figma component, bind variables, rename layers.
4. Put Figma file link in `design/DESIGN.md`, so design and render stay tied.

**Web screen: only 1440 width reaches Figma.** Import captures rendered width, so responsive reflows reviewed as screenshots in report, not Figma frames. Narrow layout that is design in own right, not reflow, = separate screen — and in repo with native app, usually belongs to native `<ui>`.

On Starter, components stay file-local, can't be published — keep whole system in one file, work in **drafts** (unlimited) not team folder (3 files).

Figma edits don't survive re-import. Treat file as output: fix HTML, re-import, name new frame `<name> vN`, don't import over old one.

## Landing pages are a different pass

Page that sells product is not variant of screen behind login. Hierarchy from sales argument, substance from copy and photographs; app screen's from data and one key question. Tool built for one produces slop in other.

Pass has own generator, own gates, own output folder: `references/landing-page.md`. Brand colours shared with app design; type scale, density, component vocabulary deliberately not.

Build app first when both in scope — product shot of existing screen beats invented mockup; landing page built first must invent product it sells.

## Revising

Revision's blast radius decided by what changed, stated before any work starts.

| Changed | Re-run |
|---|---|
| one screen | phases 2–3 for that screen |
| `components.md` entry | phases 2–3 for **every screen that uses it** |
| tokens | the token export, phases 2–3 for **all** screens, re-import variables |
| the direction in `DESIGN.md` | phase 1 onwards for the whole repo |

Changing direction after screens exist = expensive, usually wrong. State cost, get explicit yes before starting. Never re-deal direction while building screen — that is how three finished screens stop matching.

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
| Building screen before tokens committed | phase 1 first, always |
| Treating template's token set as schema | derive from brief; template = example |
| Hardcoding value because no token exists | add token, then reference it |
| Building screen N without reading `components.md` | read first, append after |
| Lorem ipsum, `$1,234.00`, "Category 1" | real amounts, dates, names from brief |
| `position: absolute` for layout | flex or grid only |
| Running gate without serving screens | both checks want URL |
| Looping on gate until perfect | two rounds, then report what left |
| Importing into Figma to preview result | gate is phase 3; import is hand-off |
| Re-dealing direction mid-build | repo-wide revision; stop and ask |
| Fixing layer tree inside Figma | fix HTML, re-import as `vN` |
| Running whole pipeline in main thread | dispatch `design-build` |
| Guessing workspaces inside subagent | `/design` confirms first; subagent stops instead |
| Looking for ADRs or schema in frontend app | they live in `<api>`; `<ui>` has none |
| Writing into app not scaffolded yet | scaffold shell, or use repo root |
| Porting native screen's HTML into React Native | drawing surface; read Figma and tokens |
| One `components.md` doing both platforms | shared roles repo-wide, markup per `<ui>` |
| Native screen authored at 1440 | 390, fixed |
| Reaching for animated component libraries | runtime-only, no Figma representation |