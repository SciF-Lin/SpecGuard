// Terminal rendering for SpecGuard reports.

const SYMBOLS = { pass: '✔', fail: '✖', warn: '!' };
const COLORS = {
  reset: '\u001b[0m',
  green: '\u001b[32m',
  red: '\u001b[31m',
  yellow: '\u001b[33m',
  dim: '\u001b[2m',
  bold: '\u001b[1m',
};

function colorFor(status) {
  if (status === 'pass') return COLORS.green;
  if (status === 'fail') return COLORS.red;
  return COLORS.yellow;
}

export function renderReport(report, { quiet = false, color = true } = {}) {
  const useColor = color && process.stdout.isTTY;
  const c = useColor ? COLORS : { reset: '', green: '', red: '', yellow: '', dim: '', bold: '' };
  const lines = [];

  lines.push('');
  lines.push(`${c.bold}SpecGuard — Kiroween 2026 compliance audit${c.reset}`);
  lines.push(`${c.dim}Target: ${report.target}${c.reset}`);
  lines.push(`${c.dim}Generated: ${report.generated_at}${c.reset}`);
  lines.push('');

  for (const check of report.checks) {
    if (quiet && check.status === 'pass') continue;
    const tone = colorFor(check.status);
    const symbol = SYMBOLS[check.status];
    const severity = check.severity === 'critical' ? `${c.red}[CRITICAL]${c.reset} ` : '';
    lines.push(`${tone}${symbol}${c.reset} ${severity}${check.title}`);
    lines.push(`  ${c.dim}${check.detail}${c.reset}`);
    if (check.remediation) lines.push(`  ${c.yellow}→ ${check.remediation}${c.reset}`);
  }

  lines.push('');
  const { score, passed, failed, warned, total } = report.summary;
  const scoreColor = score === 100 ? c.green : (score >= 70 ? c.yellow : c.red);
  lines.push(`Score: ${scoreColor}${score}%${c.reset}  (${passed}/${total} passed, ${failed} failed, ${warned} warned)`);
  if (report.summary.critical) {
    lines.push(`${c.red}${c.bold}CRITICAL FAILURE: fix the red line before submitting to Kiroween.${c.reset}`);
  } else if (report.exit_code === 0) {
    lines.push(`${c.green}All checks passed. This repository is submission-ready.${c.reset}`);
  } else {
    lines.push(`${c.yellow}Review the failures above before submitting.${c.reset}`);
  }
  lines.push('');
  return lines.join('\n');
}
