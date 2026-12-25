---
name: web-performance
description: Use when writing, reviewing, or refactoring React components, Next routes / Server Components, data fetching, bundle size, or anything performance-sensitive on the web (waterfalls, re-renders, server-side cost) in this monorepo. Not for native; that is `native-performance`. Complements the `coding-conventions` skill (architecture) and eslint (mechanical rules).
---

# React & Next.js performance

Performance rules grouped by impact. This skill is the **performance axis**; architecture and conventions live in the `coding-conventions` skill (references/react.md, references/nextjs.md). When your task touches one of these areas, read the matching `rules/<name>.md` for the reason and a before/after example.

## Rules

### Eliminating waterfalls — CRITICAL
- `async-parallel` — run independent async operations in parallel with `Promise.all`.
- `async-cheap-condition-before-await` — check cheap sync guards before awaiting flags or remote values.
- `async-defer-await` — move an `await` into the branch that needs it (pairs with early returns).
- `async-dependencies` — start dependent promises early and await them together (partial-dependency graphs).
- `async-suspense-boundaries` — stream slow subtrees with `<Suspense>` instead of blocking the layout.

### Bundle size — CRITICAL
- `bundle-barrel-imports` — don't import big libraries through a barrel; use `optimizePackageImports`.
- `bundle-analyzable-paths` — keep import and file paths literal so that tools don't over-include.
- `bundle-dynamic-imports` — lazy-load heavy client-only components with `next/dynamic`.
- `bundle-defer-third-party` — load analytics/logging after hydration (dynamic `ssr: false`).
- `bundle-conditional` — dynamically import heavy modules or data only when the feature is enabled.
- `bundle-preload` — warm a lazy bundle on hover or focus.

### Server-side — HIGH
- `server-auth-actions` — authenticate and authorize inside every server action; validate first.
- `server-cache-react` — dedupe request-scoped DB/auth work with React `cache()`.
- `server-dedup-props` — pass raw data once across the RSC boundary; derive the rest in the client.
- `server-hoist-static-io` — read request-invariant assets (fonts/config) at module level, once.
- `server-no-shared-module-state` — never put request or user data in module-level state on the server.
- `server-serialization` — pass only the fields the client uses across the RSC boundary.
- `server-parallel-fetching` — co-locate each RSC fetch in its own async component so that siblings run in parallel.
- `server-parallel-nested-fetching` — chain each item's dependent fetch so that a slow one doesn't block the others.
- `server-after-nonblocking` — run logging and analytics side effects in Next `after()`, not before the response.

### Client-side data fetching — MEDIUM-HIGH
- `client-fetch-on-server` — prefer server fetching over `useEffect` fetches; add a data library deliberately if you need one.
- `client-event-listeners` — share one global window listener across hook instances via a module registry.
- `client-passive-event-listeners` — mark touch and wheel listeners `{ passive: true }` when they don't call preventDefault.
- `client-localstorage-schema` — version and minimize localStorage, and always wrap access in try/catch.

### Re-render optimization — MEDIUM
- `rerender-defer-reads` — don't subscribe to state (searchParams, store) that you read only in callbacks.
- `rerender-derived-state-no-effect` — derive values during render; don't mirror them in state via effects.
- `rerender-no-inline-components` — define components at module scope and pass props; don't nest definitions (this avoids remounts).
- `rerender-lazy-state-init` — pass a function to `useState` for expensive initial values.
- `rerender-functional-setstate` — use `setX(curr => …)` when the next state depends on the current one.
- `rerender-move-effect-to-event` — run user-action side effects in the handler, not through state and an effect.
- `rerender-transitions` — wrap frequent non-urgent updates in `startTransition`.

### Rendering — MEDIUM
- `rendering-conditional-render` — use `cond ? … : null` (not `cond && …`) so that `0`/`NaN` doesn't render.