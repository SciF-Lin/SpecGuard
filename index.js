#!/usr/bin/env node
// SpecGuard CLI entry point. Zero dependencies.

import { createReport, TargetError } from './src/checker.js';
import { renderReport } from './src/reporter.js';

const VERSION = '1.0.0';

const HELP = `SpecGuard ${VERSION} — Kiroween 2026 compliance guardian

Usage:
  node index.js check [path] [options]

Options:
  --json       Emit a single JSON report (for CI / dashboards)
  --quiet      Show only failures and warnings
  --no-color   Disable ANSI colors
  --version    Print the version
  --help       Print this help

Examples:
  node index.js check .
  node index.js check /path/to/project --json
  node index.js check . --quiet

Exit codes:
  0  all checks passed
  1  non-critical failures
  2  critical failure (e.g. .kiro is in .gitignore)
`;

function parse(argv) {
  const args = argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) return { command: 'help' };
  if (args.includes('--version') || args.includes('-v')) return { command: 'version' };
  const command = args[0] && !args[0].startsWith('--') ? args[0] : 'check';
  const pathArg = args.slice(1).find((arg) => !arg.startsWith('--')) || process.cwd();
  return {
    command,
    path: pathArg,
    json: args.includes('--json'),
    quiet: args.includes('--quiet'),
    color: !args.includes('--no-color') && !process.env.NO_COLOR,
  };
}

function main() {
  const options = parse(process.argv);

  if (options.command === 'help') {
    process.stdout.write(HELP);
    return;
  }
  if (options.command === 'version') {
    process.stdout.write(`SpecGuard ${VERSION}\n`);
    return;
  }
  if (options.command !== 'check') {
    process.stderr.write(`Unknown command: ${options.command}\n\n${HELP}`);
    process.exitCode = 1;
    return;
  }

  let report;
  try {
    report = createReport(options.path);
  } catch (error) {
    if (error instanceof TargetError) {
      process.stderr.write(`SpecGuard: ${error.message}\n`);
      process.exitCode = 1;
      return;
    }
    throw error;
  }

  if (options.json) {
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  } else {
    process.stdout.write(renderReport(report, { quiet: options.quiet, color: options.color }));
  }
  process.exitCode = report.exit_code;
}

main();
