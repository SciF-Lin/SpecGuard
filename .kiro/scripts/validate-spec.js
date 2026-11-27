#!/usr/bin/env node
// Agent Hook: validate-spec-completeness
// Triggered by PostFileSave on .kiro/specs/**/*.md
// Reads the saved file path from Kiro's STDIN JSON context, then checks
// that the containing spec folder has requirements.md, design.md and tasks.md.

import fs from 'node:fs';
import path from 'node:path';

const REQUIRED = ['requirements.md', 'design.md', 'tasks.md'];

function readContext() {
  try {
    const raw = fs.readFileSync(0, 'utf8').trim();
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

const ctx = readContext();
const root = process.cwd();
const specsDir = path.join(root, '.kiro', 'specs');

if (!fs.existsSync(specsDir)) {
  console.log('[SpecGuard hook] no .kiro/specs directory found — nothing to validate.');
  process.exit(0);
}

const folders = fs.readdirSync(specsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => path.join(specsDir, entry.name));

let failures = 0;
for (const folder of folders) {
  const missing = REQUIRED.filter((file) => !fs.existsSync(path.join(folder, file)));
  if (missing.length) {
    failures += 1;
    console.error(`[SpecGuard hook] incomplete spec: ${path.basename(folder)} — missing ${missing.join(', ')}`);
  }
}

if (failures) {
  console.error(`[SpecGuard hook] ${failures} incomplete spec(s). Kiro should complete the missing artifacts.`);
  process.exitCode = 1;
} else {
  console.log(`[SpecGuard hook] all ${folders.length} spec(s) are complete.`);
}
