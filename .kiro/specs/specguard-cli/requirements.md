# Requirements Document

## Introduction

SpecGuard is a zero-dependency command-line tool and local web dashboard that helps Kiro-powered teams keep their spec-driven development artifacts healthy and their Kiroween 2026 submissions compliant. Its signature feature is detecting the exact disqualification red line — a `.gitignore` that excludes `.kiro/` — before it costs a team the contest.

## Glossary

- **SpecGuard**: The CLI and dashboard produced by this specification.
- **Kiro artifact**: A file under `.kiro/specs`, `.kiro/hooks`, or `.kiro/steering`.
- **Red line**: Any `.gitignore` pattern that ignores `.kiro`, `.kiro/`, or `/.kiro`.
- **Target project**: The directory passed to `specguard check`.
- **Compliance report**: The structured result of running all rules against a target project.

## Requirements

### Requirement 1: Locate and inspect a target project

**User Story:** As a developer, I want to point SpecGuard at any directory, so that I can audit it without installing anything into that project.

#### Acceptance Criteria

1. WHEN `specguard check <path>` is invoked with a valid directory THEN SpecGuard SHALL inspect that directory.
2. WHEN `<path>` is omitted THEN SpecGuard SHALL default to the current working directory.
3. WHEN `<path>` does not exist or is not a directory THEN SpecGuard SHALL exit with a non-zero code and a clear error message.
4. WHEN a target contains no `.kiro` directory THEN SpecGuard SHALL still produce a complete report instead of aborting.

### Requirement 2: Verify the `.kiro` root and its three pillars

**User Story:** As a Kiroween participant, I want to confirm my repo shows real spec, hook, and steering usage, so that judges can see how I used Kiro.

#### Acceptance Criteria

1. WHEN a target has a `.kiro` directory THEN SpecGuard SHALL report the root as present.
2. WHEN `.kiro/specs` is missing or empty THEN SpecGuard SHALL emit a failing check with remediation text.
3. WHEN a spec folder lacks `requirements.md`, `design.md`, or `tasks.md` THEN SpecGuard SHALL list the missing files.
4. WHEN `.kiro/hooks` contains no valid hook JSON file THEN SpecGuard SHALL fail the hook pillar.
5. WHEN a hook file is malformed JSON THEN SpecGuard SHALL report the offending filename.
6. WHEN `.kiro/steering` contains no Markdown file THEN SpecGuard SHALL fail the steering pillar.

### Requirement 3: Enforce the `.gitignore` red line

**User Story:** As a contestant, I want SpecGuard to catch an ignored `.kiro` directory, so that my submission is not disqualified.

#### Acceptance Criteria

1. WHEN `.gitignore` contains `.kiro`, `.kiro/`, `/.kiro`, or an equivalent glob THEN SpecGuard SHALL emit a `critical` severity finding.
2. WHEN a critical finding exists THEN SpecGuard SHALL exit with code 2.
3. WHEN `.gitignore` is clean THEN SpecGuard SHALL emit an explicit passing check.
4. WHEN a tracked `.kiro` file is ignored by a rule THEN SpecGuard SHALL print the exact `git rm --cached` remediation command.
5. WHEN `.gitignore` is absent THEN SpecGuard SHALL warn that the project has no ignore policy.

### Requirement 4: Verify open-source license visibility

**User Story:** As a contestant, I want to prove my repo is open source, so that the license is visible in the GitHub About section.

#### Acceptance Criteria

1. WHEN `LICENSE` or `LICENSE.md` exists THEN SpecGuard SHALL detect whether it is an MIT license.
2. WHEN no license file exists THEN SpecGuard SHALL fail with remediation `gh repo edit --license mit`.
3. WHEN a non-MIT license exists THEN SpecGuard SHALL still pass the "open source" check but flag the license type.

### Requirement 5: Produce human and machine readable reports

**User Story:** As a developer, I want readable terminal output and JSON output, so that I can use SpecGuard both interactively and in CI.

#### Acceptance Criteria

1. WHEN run without `--json` THEN SpecGuard SHALL print a colorized summary with pass/fail symbols and a final score.
2. WHEN run with `--json` THEN SpecGuard SHALL print a single valid JSON document and nothing else.
3. WHEN run with `--quiet` THEN SpecGuard SHALL suppress passing checks and show only failures.
4. WHEN all checks pass THEN SpecGuard SHALL exit with code 0.
5. WHEN non-critical checks fail THEN SpecGuard SHALL exit with code 1.

### Requirement 6: Offer a local web dashboard

**User Story:** As a visual reviewer, I want a browser dashboard, so that I can scan a project and see a polished report without memorizing CLI flags.

#### Acceptance Criteria

1. WHEN `npm start` is run THEN a local HTTP server SHALL listen on `127.0.0.1:4173`.
2. WHEN `GET /` is requested THEN the server SHALL return the dashboard HTML.
3. WHEN `POST /api/scan` receives a path THEN the server SHALL return the same JSON report as the CLI.
4. WHEN the path is outside the allowed root THEN the server SHALL return HTTP 400.
5. WHEN the server starts THEN it SHALL print the dashboard URL to stdout.
