---
inclusion: always
---

# Technology Stack

## Runtime

- **Node.js 20+** (developed and tested on Node 22). ES modules via `"type": "module"`.
- **No runtime or dev dependencies.** Everything uses Node core: `fs`, `path`, `http`, `url`, `assert`, `node:test`.

## Why zero dependencies

Judges and contestants must be able to clone the repo and run it immediately. `npm install` adds friction and supply-chain risk. Keeping the dependency graph empty makes `node index.js check .` work on a fresh machine with only Node installed.

## Structure conventions

- CLI entry: `index.js` at repository root.
- Rule engine: `src/rules.js` (rule registry), `src/checker.js` (orchestration), `src/reporter.js` (rendering).
- Web dashboard: `web/server.js` plus static files in `web/public/`.
- Kiro artifacts: `.kiro/specs`, `.kiro/hooks`, `.kiro/steering`, and hook helper scripts in `.kiro/scripts`.
- Tests: `test/*.test.js` using `node:test`.

## Coding standards

- Use named exports; avoid default exports.
- Prefer `const`; use `let` only when reassignment is required.
- Every rule follows `{ id, title, severity, run(ctx) }` and never throws to the caller.
- All user-facing strings are English so international judges can read them.
- Functions that touch the filesystem accept an injectable `root` path for testability.

## Testing

- Run `node --test` from the repository root.
- Use `fs.mkdtempSync` fixtures; clean up with `fs.rmSync({ recursive: true, force: true })`.
- Assert exit-code mapping and JSON validity, not just rule internals.

## Constraints

- The web server binds to `127.0.0.1` only and validates paths against an allowlisted root.
- No telemetry, no network calls, no writes to the scanned project.
