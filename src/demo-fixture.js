// Deterministic fixture factory for the hosted SpecGuard demo.
// Builds a temporary project tree that exercises the real rule engine.

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

export function makeDemoFixture(scenario = 'compliant') {
  const redline = scenario === 'redline';
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'specguard-demo-'));

  const kiro = path.join(root, '.kiro');
  fs.mkdirSync(path.join(kiro, 'specs', 'specguard-cli'), { recursive: true });
  fs.mkdirSync(path.join(kiro, 'hooks'), { recursive: true });
  fs.mkdirSync(path.join(kiro, 'steering'), { recursive: true });

  const specDir = path.join(kiro, 'specs', 'specguard-cli');
  fs.writeFileSync(path.join(specDir, 'requirements.md'), '# Requirements\n\nSpecGuard demo requirements.\n');
  fs.writeFileSync(path.join(specDir, 'design.md'), '# Design\n\nRule engine architecture.\n');
  fs.writeFileSync(path.join(specDir, 'tasks.md'), '# Tasks\n\nImplementation plan.\n');

  fs.writeFileSync(path.join(kiro, 'hooks', 'guard-gitignore-redline.json'), JSON.stringify({
    version: 'v1',
    hooks: [{
      name: 'guard-gitignore-redline',
      trigger: 'PostFileSave',
      matcher: '(^|[/\\\\])\\.gitignore$',
      action: { type: 'command', command: 'node .kiro/scripts/guard-gitignore.js' },
    }],
  }));

  for (const file of ['product.md', 'tech.md', 'structure.md']) {
    fs.writeFileSync(path.join(kiro, 'steering', file), `---\ninclusion: always\n---\n# ${file}\n`);
  }

  fs.writeFileSync(path.join(root, 'LICENSE'), 'MIT License\n\nCopyright (c) 2026 SpecGuard\n');
  fs.writeFileSync(path.join(root, 'README.md'), '# SpecGuard demo\n\n'.repeat(30));

  // THE RED LINE: this single line is what disqualifies a Kiroween submission.
  const gitignore = redline ? 'node_modules/\n.kiro/\n' : 'node_modules/\n.DS_Store\n';
  fs.writeFileSync(path.join(root, '.gitignore'), gitignore);

  return root;
}

export function removeDemoFixture(root) {
  try { fs.rmSync(root, { recursive: true, force: true }); } catch { /* best effort */ }
}
