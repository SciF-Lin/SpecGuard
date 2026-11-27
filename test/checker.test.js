import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createReport, TargetError } from '../src/checker.js';
import { KIRO_IGNORE_PATTERN } from '../src/rules.js';

function fixture() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'specguard-'));
  fs.mkdirSync(path.join(root, '.kiro', 'specs', 'demo'), { recursive: true });
  fs.mkdirSync(path.join(root, '.kiro', 'hooks'), { recursive: true });
  fs.mkdirSync(path.join(root, '.kiro', 'steering'), { recursive: true });
  for (const file of ['requirements.md', 'design.md', 'tasks.md']) {
    fs.writeFileSync(path.join(root, '.kiro', 'specs', 'demo', file), `# ${file}\n\nContent.\n`);
  }
  fs.writeFileSync(path.join(root, '.kiro', 'hooks', 'demo.json'), JSON.stringify({
    version: 'v1',
    hooks: [{ name: 'demo', trigger: 'PostFileSave', action: { type: 'command', command: 'echo ok' } }],
  }));
  fs.writeFileSync(path.join(root, '.kiro', 'steering', 'product.md'), '---\ninclusion: always\n---\n# Product\n');
  fs.writeFileSync(path.join(root, 'LICENSE'), 'MIT License\n\nCopyright (c) 2026 SpecGuard\n');
  fs.writeFileSync(path.join(root, 'README.md'), '# SpecGuard\n\n'.repeat(30));
  fs.writeFileSync(path.join(root, '.gitignore'), 'node_modules/\n.DS_Store\n');
  return root;
}

function cleanup(root) {
  fs.rmSync(root, { recursive: true, force: true });
}

test('a compliant project scores 100 and exits 0', () => {
  const root = fixture();
  try {
    const report = createReport(root);
    assert.equal(report.summary.score, 100);
    assert.equal(report.exit_code, 0);
    assert.equal(report.findings.length, 0);
  } finally { cleanup(root); }
});

test('the .gitignore red line produces exit code 2 with remediation', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, '.gitignore'), 'node_modules/\n/.kiro\n');
    const report = createReport(root);
    assert.equal(report.summary.critical, true);
    assert.equal(report.exit_code, 2);
    const redline = report.checks.find((check) => check.id === 'gitignore-redline');
    assert.equal(redline.status, 'fail');
    assert.match(redline.remediation, /git rm --cached -r \.kiro/);
  } finally { cleanup(root); }
});

test('matching the red line covers .kiro, /.kiro and .kiro/ patterns', () => {
  for (const pattern of ['.kiro', '/.kiro', '.kiro/', '.kiro/**']) {
    assert.equal(KIRO_IGNORE_PATTERN.test(pattern), true, `should match: ${pattern}`);
  }
  assert.equal(KIRO_IGNORE_PATTERN.test('node_modules/'), false);
});

test('missing license produces a non-critical failure (exit 1)', () => {
  const root = fixture();
  try {
    fs.rmSync(path.join(root, 'LICENSE'));
    const report = createReport(root);
    assert.equal(report.exit_code, 1);
    const license = report.checks.find((check) => check.id === 'license');
    assert.equal(license.status, 'fail');
    assert.match(license.remediation, /--license mit/);
  } finally { cleanup(root); }
});

test('incomplete specs are reported', () => {
  const root = fixture();
  try {
    fs.rmSync(path.join(root, '.kiro', 'specs', 'demo', 'design.md'));
    const report = createReport(root);
    const check = report.checks.find((check) => check.id === 'spec-completeness');
    assert.equal(check.status, 'fail');
    assert.match(check.detail, /design\.md/);
  } finally { cleanup(root); }
});

test('invalid hook JSON is reported without crashing', () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, '.kiro', 'hooks', 'demo.json'), '{ not json');
    const report = createReport(root);
    const check = report.checks.find((check) => check.id === 'hooks-pillar');
    assert.equal(check.status, 'fail');
  } finally { cleanup(root); }
});

test('a project with no .kiro still produces a full report', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'specguard-empty-'));
  try {
    const report = createReport(root);
    assert.equal(report.checks.length, 8);
    assert.equal(report.summary.critical, true);
  } finally { cleanup(root); }
});

test('a non-directory target throws TargetError', () => {
  assert.throws(() => createReport(path.join(os.tmpdir(), 'definitely-not-a-real-dir-12345')), TargetError);
});
