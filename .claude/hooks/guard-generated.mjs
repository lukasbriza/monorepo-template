#!/usr/bin/env node
// PreToolUse guard: block Write/Edit into generated or build output.
// Conventions live in `templates/` + source; generated artifacts are never hand-edited.
// Exit 2 blocks the tool call and shows stderr to Claude; exit 0 allows.
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

const read = (fd) => {
  try {
    return readFileSync(fd, 'utf8')
  } catch {
    return ''
  }
}

let payload
try {
  payload = JSON.parse(read(0))
} catch {
  process.exit(0) // no/invalid payload — don't block
}

const filePath = payload?.tool_input?.file_path
if (typeof filePath !== 'string' || filePath.length === 0) process.exit(0)

const p = filePath.replaceAll('\\', '/')

// Blocked: build/generated output. Ordered so the message can name the cause.
const blocked = [
  { re: /(^|\/)node_modules\//, why: 'node_modules (dependency, not source)' },
  { re: /(^|\/)dist\//, why: 'dist/ (build output)' },
  { re: /(^|\/)build\//, why: 'build/ (Nest build output)' },
  { re: /(^|\/)\.next\//, why: '.next/ (Next build output)' },
  { re: /(^|\/)\.turbo\//, why: '.turbo/ (turbo cache)' },
  { re: /(^|\/)coverage\//, why: 'coverage/ (test output)' },
  { re: /(^|\/)graphify-out\//, why: 'graphify-out/ (generated knowledge graph — rebuild with `graphify update .`)' },
  { re: /\.tsbuildinfo$/, why: 'TypeScript build info' },
  { re: /\/prisma\/generated\//, why: 'Prisma generated client (run `pnpm prisma:generate`)' },
  { re: /\/lib\/openapi-fetch\/api\.d\.ts$/, why: 'generated API types (run `pnpm api-schema:generate`)' },
  { re: /\.generated\./, why: 'generated file' },
]

// The api package may have any name, so recognise its generated types by the OpenAPI source next to them.
// A hand-written `src/schema.ts` (e.g. zod) has no `schema.json` beside it and stays editable.
const isGeneratedSchema = /\/src\/schema\.ts$/.test(p) && existsSync(path.join(path.dirname(filePath), 'schema.json'))

const hit = isGeneratedSchema
  ? { why: 'generated API types (edit `src/schema.json`, run `pnpm api-schema:generate`)' }
  : blocked.find(({ re }) => re.test(p))
if (hit) {
  console.error(
    `Blocked edit to ${filePath}\nReason: ${hit.why}.\n` +
      'This is generated/build output — edit the source (schema, template, or spec) and regenerate instead.',
  )
  process.exit(2)
}

process.exit(0)
