---
inclusion: always
---

# Kiroween 2026 Compliance Rules

These rules are non-negotiable for this repository. Kiro must follow them on every task.

## The red line

1. **NEVER** add `.kiro`, `.kiro/`, `/.kiro`, or any glob that hides the `.kiro` directory to `.gitignore`.
2. If such a line is found, remove it immediately and run `git rm --cached -r .kiro` if any `.kiro` file was previously tracked.
3. `.kiro/specs`, `.kiro/hooks`, `.kiro/steering` and `.kiro/scripts` must all be committed and visible in the public repository.

## Repository requirements

4. The repository must stay public and include an MIT `LICENSE` file so GitHub detects the license in the About section.
5. `README.md` must contain install-free run instructions and a write-up of how Kiro was used (specs, hooks, steering).
6. Source code, assets and instructions must be complete enough for a judge to run the app from a fresh clone.

## Kiro artifact quality

7. Every spec folder must contain all three files: `requirements.md`, `design.md`, `tasks.md`.
8. Agent Hooks must use the `v1` schema with PascalCase triggers such as `PostFileSave`, and every command action must point to a script that exists.
9. Steering frontmatter must be the first content in the file; valid inclusion modes are `always`, `fileMatch`, `manual`, `auto`.
10. When changing a hook, update its helper script in `.kiro/scripts` in the same change.

## Build discipline

11. Prefer Node core modules; do not introduce dependencies without explicit user approval.
12. Run `node --test` and `node index.js check .` before declaring any change complete.
13. Never fabricate results — if a check fails, report the failure and the remediation.
