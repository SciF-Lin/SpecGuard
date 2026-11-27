---
inclusion: always
---

# Product Overview

## What SpecGuard is

SpecGuard is a zero-dependency compliance guardian for spec-driven development with Kiro. It answers one question for Kiroween 2026 participants: **"Would my repository survive the judges' checklist?"**

## The problem it solves

Kiroween 2026 explicitly disqualifies submissions whose `.kiro` directory (or any sub-folder) appears in `.gitignore`. The rule is easy to miss and catastrophic when caught. Beyond that red line, judges require:

- a public GitHub repository with all source and instructions,
- a detectable open-source license visible in the GitHub About section,
- a root-level `.kiro/` directory showing real specs, hooks and steering usage.

SpecGuard turns that checklist into an executable, repeatable command.

## Target users

- Kiroween 2026 contestants auditing a repo before the December 4 deadline.
- Teams using Kiro spec-driven development who want their spec artifacts to stay complete.
- Anyone who wants a lightweight, dependency-free health check for their `.kiro` configuration.

## Key features

1. `specguard check [path]` — audits any directory without installing into it.
2. Red-line detection with exact `git rm --cached` remediation.
3. Three-pillar validation: specs, hooks, steering.
4. MIT license detection with `gh repo edit --license mit` remediation.
5. `--json` output for CI and a local themed web dashboard for visual review.

## Product principles

- **Read-only by default.** SpecGuard never modifies the target project.
- **Zero dependencies.** Only Node.js core modules, so judges can run it instantly.
- **Actionable findings.** Every failure carries a copy-pasteable remediation.
- **Honest reporting.** Never fabricate a pass; a missing directory is a real failure.
