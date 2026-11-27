#!/usr/bin/env node
// Agent Hook: validate-hook-json
// Triggered by PostFileSave on .kiro/hooks/*.json
// Ensures every hook file parses and declares version "v1" with a non-empty hooks array.

import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const hooksDir = path.join(root, '.kiro', 'hooks');

if (!fs.existsSync(hooksDir)) {
  console.log('[SpecGuard hook] no .kiro/hooks directory found — nothing to validate.');
  process.exit(0);
}

const files = fs.readdirSync(hooksDir).filter((file) => file.endsWith('.json'));
let failures = 0;

for (const file of files) {
  const full = path.join(hooksDir, file);
  try {
    const parsed = JSON.parse(fs.readFileSync(full, 'utf8'));
    if (parsed.version !== 'v1' || !Array.isArray(parsed.hooks) || parsed.hooks.length === 0) {
      throw new Error('expected { version: "v1", hooks: [...] }');
    }
    for (const hook of parsed.hooks) {
      if (!hook.name || !hook.trigger || !hook.action?.type) {
        throw new Error('hook requires name, trigger and action.type');
      }
    }
  } catch (error) {
    failures += 1;
    console.error(`[SpecGuard hook] invalid hook file ${file}: ${error.message}`);
  }
}

if (failures) {
  process.exitCode = 1;
} else {
  console.log(`[SpecGuard hook] ${files.length} hook file(s) valid.`);
}
