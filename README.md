# SpecGuard 🎃

> **Kiroween 2026 submission** — a zero-dependency compliance guardian for spec-driven development with Kiro.

SpecGuard answers one question for Kiroween contestants: **"Would my repository survive the judges' checklist?"** It turns the official submission rules into an executable command, with special attention to the #1 disqualification trap: `.kiro` in `.gitignore`.

---

## The problem

Kiroween 2026 **disqualifies** submissions whose `.kiro` directory (or any sub-folder) is ignored by git. Judges also require a public repo, a detectable open-source license visible in the GitHub About section, and a root-level `.kiro/` folder showing real specs, hooks and steering usage. These rules are easy to miss and catastrophic when caught at review time.

SpecGuard converts that checklist into a repeatable, read-only audit.

## Category

**Frankenstein** — stitches together a spec-driven rule engine, Kiro Agent Hooks, Kiro steering, a CLI, and a costume-themed local web dashboard into one coherent tool. It also demonstrates **Skeleton Crew** traits: the rule engine is a clean foundation usable by both the CLI and web front ends.

## Quick start

No `npm install` required. Node.js 20+ is the only prerequisite.

```bash
# Audit the current repository
node index.js check .

# Machine-readable output for CI
node index.js check . --json

# Only show failures
node index.js check . --quiet

# Launch the themed web dashboard
npm start
# → http://127.0.0.1:4173

# Run the test suite
node --test
```

### Exit codes

| Code | Meaning |
| --- | --- |
| `0` | All checks passed — submission-ready |
| `1` | Non-critical failures found |
| `2` | **Critical failure** — e.g. `.kiro` is in `.gitignore` |

## What SpecGuard checks

1. **`.kiro/` root** — present at repository root.
2. **Specs pillar** — at least one spec folder with `requirements.md`, `design.md`, `tasks.md`.
3. **Hooks pillar** — valid `v1` Agent Hook JSON files.
4. **Steering pillar** — Markdown guidance with correct inclusion modes.
5. **`.gitignore` red line** *(critical)* — rejects `.kiro`, `/.kiro`, `.kiro/`, and matching globs, with an exact `git rm --cached -r .kiro` remediation.
6. **License** — MIT detection with `gh repo edit --license mit` remediation.
7. **README** — substantive documentation present.

## How Kiro was used to build this project

### Spec-driven development

The whole tool is specified in `.kiro/specs/specguard-cli/` using the classic three-artifact structure:

- **`requirements.md`** — six numbered requirements with user stories and testable acceptance criteria. Requirement 3 encodes the `.gitignore` red line directly.
- **`design.md`** — architecture diagram, rule contract, data model, error handling and testing strategy.
- **`tasks.md`** — an implementation checklist that tracked each rule, reporter and front end.

Writing the spec first meant every later decision (rule severity, exit codes, remediation text) could be traced back to an acceptance criterion instead of being improvised during vibe coding.

### Agent Hooks

Three project hooks in `.kiro/hooks/` automate quality gates. Each uses the `v1` schema with a `PostFileSave` trigger and a command action pointing to a real script in `.kiro/scripts/`:

| Hook | Trigger | What it automates |
| --- | --- | --- |
| `validate-spec-completeness.json` | save in `.kiro/specs/**/*.md` | Verifies the requirement/design/tasks trio after every spec edit |
| `guard-gitignore-redline.json` | save `.gitignore` | Blocks the disqualifying `.kiro` ignore line the instant it is written |
| `validate-hook-json.json` | save in `.kiro/hooks/*.json` | Validates hook JSON and `v1` schema before the session continues |

The red-line hook is the most valuable: it converts a passive contest rule into an active guardrail that fires at the moment a developer is most likely to make the mistake.

### Steering docs

`.kiro/steering/` contains four files with frontmatter as the first bytes:

- `product.md`, `tech.md`, `structure.md` — `inclusion: always`, giving Kiro permanent knowledge of the product purpose, the zero-dependency Node stack, and the repository layout.
- `kiroween-compliance.md` — `inclusion: always`, a hard rule set that keeps the red line, license visibility and artifact quality in Kiro's context on every interaction.

This eliminated repeated explanations: once the steering existed, Kiro consistently respected "no dependencies", "no `.kiro` in `.gitignore`", and "every hook needs a real script" without re-prompting.

### Vibe mode vs. specs

Vibe mode was useful for rapid UI ideation in `web/public`, but the compliance-critical parts (rules, exit codes, red-line regex) were driven by the spec. The difference was measurable: spec-driven code had explicit acceptance criteria to verify, while vibe-coded UI needed a later pass to align with the design doc.

## Repository structure

```
.
├── .kiro/
│   ├── specs/specguard-cli/    # requirements / design / tasks
│   ├── hooks/                  # 3 Agent Hooks (v1 schema)
│   ├── scripts/                # command actions for the hooks
│   └── steering/               # product / tech / structure / compliance
├── src/                        # rules, checker, reporter
├── web/                        # local HTTP server + themed dashboard
├── test/                       # node:test suites
├── index.js                    # CLI
└── LICENSE                     # MIT
```

## License

MIT — see [LICENSE](./LICENSE).
