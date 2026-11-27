#!/usr/bin/env node
// Agent Hook: guard-gitignore-redline
// Triggered by PostFileSave on .gitignore
// Kiroween 2026 disqualifies repos that ignore .kiro. This script fails loudly
// so the agent is forced to repair .gitignore before continuing.

import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const ignorePath = path.join(root, '.gitignore');

// Exact red-line patterns plus common globs that would hide .kiro.
const RED_LINE = /(^|\/)\.kiro(\/|$|\s)|^\.kiro\b|^\/\.kiro\b|\.kiro\/\*|\*\.kiro/i;

if (!fs.existsSync(ignorePath)) {
  console.log('[SpecGuard hook] no .gitignore — nothing to guard.');
  process.exit(0);
}

const lines = fs.readFileSync(ignorePath, 'utf8').split(/\r?\n/);
const offenders = lines
  .map((line, index) => ({ line: line.trim(), number: index + 1 }))
  .filter(({ line }) => line && !line.startsWith('#') && RED_LINE.test(line));

if (offenders.length) {
  for (const { line, number } of offenders) {
    console.error(`[SpecGuard hook] RED LINE at .gitignore:${number}: ${line}`);
  }
  console.error('[SpecGuard hook] Remove these lines. Then run: git rm --cached -r .kiro');
  console.error('[SpecGuard hook] Ignoring .kiro disqualifies a Kiroween 2026 submission.');
  process.exitCode = 1;
} else {
  console.log('[SpecGuard hook] .gitignore is clean — .kiro is tracked.');
}
