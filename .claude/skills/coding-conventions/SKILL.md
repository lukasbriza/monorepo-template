---
name: coding-conventions
description: Use when writing, editing, or reviewing any code in this monorepo — TypeScript, React (MUI + Emotion or CSS Modules + Base UI), Next.js, React Native (Expo), or NestJS — components, hooks, routes, modules, types, state, or naming. Covers conventions on top of @lukasbriza/eslint-config; read references/<framework>.md for framework specifics.
---

## Overview

Cross-cutting conventions for the whole monorepo. `@lukasbriza/eslint-config` and `prettier-config` **already enforce** the mechanical rules (formatting, import order, `import type`, unused vars, quotes, `type` over `interface`), so don't restate them. This skill covers what the tooling can't. For framework specifics, read the matching reference:

| Working on… | Read |
|---|---|
| React components, hooks, styling (MUI + Emotion **or** CSS Modules + Base UI) | `references/react.md` |
| React Native (Expo), @emotion/native, Expo Router | `references/react-native.md` |
| Next.js App Router, RSC, i18n | `references/nextjs.md` |
| NestJS modules, DTOs, Prisma | `references/nestjs.md` |

Performance is a separate axis: see the `web-performance` (web/Next) and `native-performance` (Expo/RN) skills.

## When to Use

- Writing or editing any `.ts` / `.tsx` file
- Reviewing a diff for convention adherence
- Naming, structuring or typing something

## Naming

| Thing | Convention | Example |
|---|---|---|
| File / folder | `kebab-case` | `root-layout.tsx`, `mui-typography.ts` |
| Component / type / enum | `PascalCase` | `WebTheme`, `AsyncWebLayout` |
| Hook / function / variable | `camelCase` | `useTheme`, `getScopedI18n` |
| Constant / enum value | `SCREAMING_SNAKE_CASE` | `DEFAULT_LOCALE` |
| CSS class / variable | `kebab-case` / `--prefix-name` | `.badge`, `--color-primary` |

Boolean variables require a prefix:

| Prefix | Meaning | Example |
|---|---|---|
| `is*` | state / type check | `isProvided`, `isEligible` |
| `has*` | value present | `hasTheme` |
| `should*` | conditional intent | `shouldForwardProp` |
| `allow*` / `with*` | permission / feature flag | `withPrisma` |

Handler naming:

| Prefix | Role | Example |
|---|---|---|
| `on*` | callback prop from parent | `onChange`, `onSubmit` |
| `handle*` | internal handler | `handleSubmit` |
| `resolve*` / `get*` | computation / transform | `resolveLabel`, `getUsers` |

## Functions & types

- **Arrow-function consts**, not `function` declarations. Exceptions: generator functions, and Next route handlers (`export const GET = async …` is preferred, `function` is allowed). Use `class` only for Nest providers and decorated classes, and for custom `Error` subclasses.
- **Named exports.** Use a default export only where the framework requires it (Next `page`/`layout` re-exports, Nest `bootstrap`, config files).
- `type` over `interface` (enforced). Use `interface` only for MUI module augmentation or a global augmentation (`declare global`).
- Compose types with `Pick` / `Omit` / `&` instead of re-declaring shapes.
- Type children as `ReactNode`, never `JSX.Element`. Import React types directly (`import type { ChangeEvent } from 'react'`), never `React.ChangeEvent`.

## Control flow

- Prefer an **early return** over nested `if/else`. Keep the happy path flat.
- **No nested ternaries** (enforced): use `if / else if` or an early return. A single short ternary in JSX or a `const` is fine.
- Prefer `.map/.filter/.reduce/.forEach`. Use `for…of` only for `break`/`continue` or sequential `await`.
- **No `await` inside an argument** (`toView(await findOwned(id))`, `fn(a, await b())`): await into a named `const` first, then pass it. Do one thing per line. In tests, assert a promise with `await expect(promise).resolves.toEqual(…)`, not `expect(await promise)`.
- Use `?.` and `??` for null/undefined. Compare explicitly (`=== null`) only when the distinction matters.

## Comments

- Write one short line in plain English that a junior understands at a glance. No multi-line prose, no insider jargon.
- Comment only non-obvious logic, workarounds and guards. The default is no comment.
- Never restate well-named code. If the "why" does not fit on one line, rename the symbol.

## Boundaries

- A package's public API is its `src/index.ts`. Import from the package root (`@lukasbriza/x`); never deep-import internals.
- Shared config is consumed as packages, never copied.
- Never edit generated output: `dist/`, `build/`, `.next/`, `*.generated.*`, prisma `generated/`.
- Edit conventions in `templates/` and the shared packages, not in scaffolded copies.

## Common Mistakes

| Mistake | Instead |
|---|---|
| `function foo() {}` | `const foo = () => {}` |
| `interface Props {}` (non-augmentation) | `type Props = {}` |
| Nested ternary | `if / else if` or early return |
| Deep import `@lukasbriza/theme/src/...` | import from `@lukasbriza/theme` |
| `React.ReactNode` | `import type { ReactNode } from 'react'` |
| Restating code in comment | delete or rename symbol |