// Rule registry for SpecGuard.
// Each rule: { id, title, severity, run(ctx) }
// ctx = { root, exists, read, list, files }
// A rule never throws; it returns { status, detail, remediation? }.

const KIRO_IGNORE_PATTERN = /(^|\/)\.kiro(\/|$|\s)|^\.kiro\b|^\/\.kiro\b|\.kiro\/\*|\*\.kiro/i;

const pass = (detail) => ({ status: 'pass', detail });
const fail = (detail, remediation) => ({ status: 'fail', detail, remediation });
const warn = (detail, remediation) => ({ status: 'warn', detail, remediation });

function specFolders(ctx) {
  const specsDir = ctx.path.join(ctx.root, '.kiro', 'specs');
  if (!ctx.exists(specsDir)) return [];
  return ctx.list(specsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => ctx.path.join(specsDir, entry.name));
}

export const rules = [
  {
    id: 'kiro-root',
    title: 'Root .kiro/ directory exists',
    severity: 'critical',
    run(ctx) {
      const dir = ctx.path.join(ctx.root, '.kiro');
      if (!ctx.exists(dir)) {
        return fail('No .kiro directory at the repository root.',
          'Create .kiro/ with specs/, hooks/ and steering/ subdirectories.');
      }
      return pass('.kiro/ found at repository root.');
    },
  },
  {
    id: 'specs-pillar',
    title: '.kiro/specs contains at least one spec',
    severity: 'error',
    run(ctx) {
      const folders = specFolders(ctx);
      if (!folders.length) {
        return fail('No spec folders found under .kiro/specs.',
          'Add .kiro/specs/<feature>/ with requirements.md, design.md and tasks.md.');
      }
      return pass(`${folders.length} spec folder(s) found.`);
    },
  },
  {
    id: 'spec-completeness',
    title: 'Every spec has requirements, design and tasks',
    severity: 'error',
    run(ctx) {
      const required = ['requirements.md', 'design.md', 'tasks.md'];
      const folders = specFolders(ctx);
      if (!folders.length) return warn('No specs to validate.');
      const incomplete = [];
      for (const folder of folders) {
        const missing = required.filter((file) => !ctx.exists(ctx.path.join(folder, file)));
        if (missing.length) incomplete.push(`${ctx.path.basename(folder)}: ${missing.join(', ')}`);
      }
      if (incomplete.length) {
        return fail(`Incomplete specs — ${incomplete.join('; ')}`,
          'Add the missing artifacts to each spec folder.');
      }
      return pass(`All ${folders.length} spec(s) have the full trio.`);
    },
  },
  {
    id: 'hooks-pillar',
    title: '.kiro/hooks contains valid v1 Agent Hooks',
    severity: 'error',
    run(ctx) {
      const dir = ctx.path.join(ctx.root, '.kiro', 'hooks');
      if (!ctx.exists(dir)) {
        return fail('No .kiro/hooks directory.', 'Create .kiro/hooks/ with at least one v1 JSON hook.');
      }
      const files = ctx.list(dir).filter((file) => file.endsWith('.json'));
      if (!files.length) {
        return fail('No hook JSON files found.', 'Add a .kiro/hooks/<name>.json file using the v1 schema.');
      }
      const invalid = [];
      for (const file of files) {
        try {
          const parsed = JSON.parse(ctx.read(ctx.path.join(dir, file)));
          if (parsed.version !== 'v1' || !Array.isArray(parsed.hooks) || !parsed.hooks.length) {
            invalid.push(`${file} (expected version "v1" and a non-empty hooks array)`);
          }
        } catch (error) {
          invalid.push(`${file} (${error.message})`);
        }
      }
      if (invalid.length) return fail(`Invalid hook files — ${invalid.join('; ')}`, 'Fix the JSON schema to { version: "v1", hooks: [...] }.');
      return pass(`${files.length} valid hook file(s).`);
    },
  },
  {
    id: 'steering-pillar',
    title: '.kiro/steering contains Markdown guidance',
    severity: 'error',
    run(ctx) {
      const dir = ctx.path.join(ctx.root, '.kiro', 'steering');
      if (!ctx.exists(dir)) {
        return fail('No .kiro/steering directory.', 'Create .kiro/steering/ with product.md, tech.md and structure.md.');
      }
      const files = ctx.list(dir).filter((file) => file.endsWith('.md'));
      if (!files.length) return fail('No steering Markdown files.', 'Add at least one .md steering file.');
      return pass(`${files.length} steering file(s) found.`);
    },
  },
  {
    id: 'gitignore-redline',
    title: '.gitignore does not hide .kiro (DISQUALIFICATION RED LINE)',
    severity: 'critical',
    run(ctx) {
      const file = ctx.path.join(ctx.root, '.gitignore');
      if (!ctx.exists(file)) {
        return warn('No .gitignore found. Ensure .kiro is never ignored.',
          'Add a .gitignore that does NOT contain .kiro, .kiro/ or /.kiro.');
      }
      const lines = ctx.read(file).split(/\r?\n/);
      const offenders = lines
        .map((line, index) => ({ line: line.trim(), number: index + 1 }))
        .filter(({ line }) => line && !line.startsWith('#') && KIRO_IGNORE_PATTERN.test(line));
      if (offenders.length) {
        const description = offenders.map(({ line, number }) => `line ${number}: "${line}"`).join('; ');
        return fail(`RED LINE — .kiro is ignored (${description}).`,
          'Remove those lines, then run: git rm --cached -r .kiro');
      }
      return pass('.gitignore is clean — .kiro is not ignored.');
    },
  },
  {
    id: 'license',
    title: 'Open-source license is present',
    severity: 'error',
    run(ctx) {
      const candidates = ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'COPYING'];
      const found = candidates.find((name) => ctx.exists(ctx.path.join(ctx.root, name)));
      if (!found) {
        return fail('No license file found.',
          'Add an MIT LICENSE or run: gh repo edit <owner>/<repo> --license mit');
      }
      const text = ctx.read(ctx.path.join(ctx.root, found));
      const kind = /MIT License/i.test(text) ? 'MIT' : (/Apache License/i.test(text) ? 'Apache-2.0' : 'custom');
      if (kind !== 'MIT') return warn(`License detected: ${kind}. GitHub About visibility may vary.`);
      return pass('MIT LICENSE detected — visible in GitHub About section.');
    },
  },
  {
    id: 'readme',
    title: 'README.md documents the project',
    severity: 'warning',
    run(ctx) {
      const file = ctx.path.join(ctx.root, 'README.md');
      if (!ctx.exists(file)) return warn('No README.md found.', 'Add a README with run instructions and a Kiro write-up.');
      const text = ctx.read(file);
      if (text.length < 200) return warn('README.md is very short.', 'Expand the README with setup, usage and Kiro usage notes.');
      return pass('README.md present with substantive content.');
    },
  },
];

export { KIRO_IGNORE_PATTERN };
