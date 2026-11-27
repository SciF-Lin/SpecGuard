---
inclusion: always
---

# Project Structure

## Layout

```
SpecGuard/
├── .kiro/
│   ├── specs/specguard-cli/       # requirements.md, design.md, tasks.md
│   ├── hooks/                     # Agent Hook JSON files (v1 schema)
│   ├── scripts/                   # command actions invoked by hooks
│   └── steering/                  # product / tech / structure / compliance
├── src/
│   ├── rules.js                   # rule registry
│   ├── checker.js                 # report construction
│   └── reporter.js                # terminal rendering
├── web/
│   ├── server.js                  # local HTTP server
│   └── public/                    # index.html, styles.css, app.js
├── test/                          # node:test suites
├── index.js                       # CLI entry
├── package.json
├── LICENSE                        # MIT
└── README.md
```

## Naming conventions

- Kebab-case for files (`validate-spec.js`, `guard-gitignore-redline.json`).
- Lowercase snake_case for object keys in JSON reports (`exit_code` in web payloads, `exitCode` in JS internals).
- Rule ids are lowercase kebab-case and stable — they are part of the JSON API.

## Import patterns

- Use `node:` prefixed imports for core modules: `import fs from 'node:fs'`.
- Use relative imports with explicit `.js` extensions: `import { rules } from './rules.js'`.

## Architectural decisions

- Rules are pure functions over a context object; no rule imports another rule.
- The checker catches per-rule errors so one broken rule cannot hide the rest of the report.
- The web API reuses `createReport`, so CLI and dashboard can never disagree.

## What to preserve when editing

- Never add `.kiro` to `.gitignore` — it disqualifies the submission (see `kiroween-compliance.md`).
- Keep hooks valid `v1` JSON with PascalCase triggers: `PostFileSave`.
- Keep steering frontmatter as the very first bytes of the file.
