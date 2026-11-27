# Design Document

## Overview

SpecGuard is a single-process Node.js application built from Node core modules only (`fs`, `path`, `http`, `url`). It has two front ends — a CLI and a local web dashboard — sharing one pure rule engine. The rule engine never mutates the target project; it only reads and returns findings. This keeps the tool safe to run against any repository.

## Architecture

```
        CLI (index.js)          Web (web/server.js)
              │                          │
              └────────────┬─────────────┘
                           ▼
                   createReport(target)
                           │
              ┌────────────┼────────────┐
              ▼            ▼            ▼
         rules/kiro   rules/gitignore  rules/license
              └────────────┼────────────┘
                           ▼
                  { checks, findings, score }
                           │
                  ┌────────┴────────┐
                  ▼                 ▼
            terminal reporter    JSON serializer
```

## Components and Interfaces

### `src/rules.js`

Each rule is a plain object:

```js
{
  id: 'gitignore-redline',
  title: 'Kiro directory is not ignored',
  severity: 'critical' | 'error' | 'warning' | 'info',
  run(ctx) -> { status: 'pass' | 'fail' | 'warn', detail, remediation? }
}
```

`ctx` contains `{ root, fs, path, files, read }` so rules stay dependency-free and testable with a fake filesystem.

### `src/checker.js`

`createReport(root, options)` iterates rules, catches per-rule exceptions, and computes:

- `checks`: array of rule results
- `findings`: flattened failures and warnings
- `score`: percentage of passing checks
- `critical`: whether any critical rule failed
- `exitCode`: 2 (critical), 1 (other failures), 0 (clean)

### `src/reporter.js`

Renders the report for terminal output using ANSI colors guarded by `process.stdout.isTTY`. Symbols: `✔` pass, `✖` fail, `!` warn. JSON mode bypasses the reporter entirely.

### `index.js`

Argument parser supporting `check [path]`, `--json`, `--quiet`, `--version`, `--help`. No external argument parser.

### `web/server.js`

Node `http` server. Serves static files from `web/public` and exposes `POST /api/scan`. The `path` field is resolved with `path.resolve` and rejected if it escapes an allowlist root (defaults to the workspace parent). Response headers set `Cache-Control: no-store`.

## Data Model

```ts
type Check = {
  id: string;
  title: string;
  severity: 'critical' | 'error' | 'warning' | 'info';
  status: 'pass' | 'fail' | 'warn';
  detail: string;
  remediation?: string;
};

type Report = {
  target: string;
  generatedAt: string; // ISO-8601
  checks: Check[];
  findings: Check[];
  score: number;       // 0-100
  critical: boolean;
  exitCode: 0 | 1 | 2;
};
```

## Error Handling

- Missing target directory: throw a `TargetError`, caught by front ends and rendered as a single-line error.
- Unreadable file: rule emits `warn` with the path, never crashes the whole run.
- Malformed hook JSON: captured as a `fail` with the filename.
- Web API errors: HTTP 400 for bad input, HTTP 500 for unexpected failures, always JSON body.

## Testing Strategy

Tests use `node:test` and `node:assert/strict` with temporary directories created via `fs.mkdtempSync`. Each rule has a positive and a negative fixture. Integration tests assert `exitCode` mapping and that `--json` emits parseable JSON. No test dependencies.

## Security Considerations

- The web dashboard binds to `127.0.0.1` only; it is never exposed to a network interface.
- Paths are normalized and constrained to an allowlisted root before reading.
- SpecGuard never writes to the target project; remediation is advisory only.
