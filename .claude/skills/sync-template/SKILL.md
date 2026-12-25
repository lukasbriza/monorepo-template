---
name: sync-template
description: Use when pulling updates from @lukasbriza/monorepo-template into a project scaffolded from it (.claude/, shared configs, docker, husky, turbo generators, templates/), or when the user says "sync template", "update from template", "pull template changes", "upgrade the template", or "refresh the AI workflow". Not for updating existing apps/* or packages/*.
---

# Sync from monorepo-template

Updates the template-owned files in a project created from `@lukasbriza/monorepo-template`. Local changes survive. The sync never touches `apps/*`, `packages/*` or the root `CLAUDE.md`.

## When to use

- The template gained new or updated skills, agents, hooks, configs, docker files or generators.
- An older scaffolded project needs an upgrade to the current template.

## How it works

The template is a git remote (`template`). The last synced commit is stored in `.claude/.template-ref`. The sync computes the template's diff on the *owned paths* since that ref and applies it with `git apply --3way`. Local edits survive, and real conflicts show as normal merge conflict markers.

## Owned paths (maintained by the template)

`.claude/`, `turbo/generators/`, `templates/` (the sources the generators copy, including `templates/variants/`), `docker/`, `.husky/`, and the root config files (`turbo.json`, `tsconfig.json`, `prettier.config.js`, `commitlint.config.js`, `lint-staged.config.js`, `eslint.config.mjs`, `.editorconfig`, `.gitattributes`, `.npmrc`, `.nvmrc`, ignore files). Edit conventions in the template, not in scaffolded copies, so that they propagate.

The root `CLAUDE.md` is **not** an owned path, because each project keeps its own. When the template's root `CLAUDE.md` changes, compare the two files and carry the relevant parts over by hand.

## Procedure

1. From the project root, run:

   ```bash
   bash .claude/skills/sync-template/sync.sh
   ```

2. The script creates a `chore/template-sync-*` branch and applies the delta.
3. Review the diff. Resolve conflict markers (your edit vs. the template's change).
4. Commit and open a PR:

   ```bash
   git commit -m "chore: sync template $(date +%F)"
   ```

## Notes

- `templates/` is synced as plain files. Already scaffolded `apps/*` and `packages/*` are copies and stay as they are: a
  new template version reaches only what you scaffold afterwards. To update an existing app or package, compare it with
  its template by hand.
- Whether `templates/` is a pnpm workspace (`templates/*` in `pnpm-workspace.yaml`, which is yours, not synced) is your
  choice. The generators work either way: they rename every copy and refuse a name that already exists. If it is a
  workspace, run `pnpm install` after a sync: the templates bring their dependencies, and the lockfile changes.
- The first sync offers the whole `templates/` tree, so the first diff is large. A template that the template repo
  deleted is deleted here too. If you edited it, it stays, and the script lists it under "NOT applied": keep it or
  delete it by hand.
- The first run (no `.template-ref`) offers the full owned tree from the template's first commit. Review it carefully before you commit.
- Override the source with the `TEMPLATE_REMOTE` / `TEMPLATE_URL` / `TEMPLATE_BRANCH` env vars.
- The script refuses a dirty working tree. Commit or stash first.
- The script never edits `apps/*` or `packages/*`.