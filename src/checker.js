// Report construction. Pure: reads the target, never mutates it.

import fs from 'node:fs';
import path from 'node:path';
import { rules } from './rules.js';

export class TargetError extends Error {
  constructor(message) {
    super(message);
    this.name = 'TargetError';
  }
}

function makeContext(root) {
  return {
    root,
    path,
    fs,
    exists(target) {
      try { return fs.existsSync(target); } catch { return false; }
    },
    read(target) {
      return fs.readFileSync(target, 'utf8');
    },
    list(target, options) {
      return fs.readdirSync(target, options);
    },
    files: [],
  };
}

export function createReport(targetPath = process.cwd(), options = {}) {
  const root = path.resolve(targetPath);
  if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
    throw new TargetError(`Target is not a directory: ${root}`);
  }

  const ctx = makeContext(root);
  const checks = [];

  for (const rule of rules) {
    try {
      const result = rule.run(ctx);
      checks.push({
        id: rule.id,
        title: rule.title,
        severity: rule.severity,
        status: result.status,
        detail: result.detail,
        ...(result.remediation ? { remediation: result.remediation } : {}),
      });
    } catch (error) {
      checks.push({
        id: rule.id,
        title: rule.title,
        severity: rule.severity,
        status: 'fail',
        detail: `Rule crashed: ${error.message}`,
        remediation: 'Report this as a SpecGuard bug.',
      });
    }
  }

  const findings = checks.filter((check) => check.status !== 'pass');
  const critical = checks.some((check) => check.status === 'fail' && check.severity === 'critical');
  const hardFailure = checks.some((check) => check.status === 'fail' && check.severity !== 'critical');
  const passed = checks.filter((check) => check.status === 'pass').length;
  const score = checks.length ? Math.round((passed / checks.length) * 100) : 0;
  const exitCode = critical ? 2 : (hardFailure ? 1 : 0);

  return {
    target: root,
    generated_at: new Date().toISOString(),
    summary: {
      total: checks.length,
      passed,
      failed: checks.filter((check) => check.status === 'fail').length,
      warned: checks.filter((check) => check.status === 'warn').length,
      score,
      critical,
    },
    checks,
    findings,
    exit_code: exitCode,
  };
}
