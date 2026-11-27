const scanButton = document.getElementById('scan');
let scenario = 'compliant';

document.querySelectorAll('.scenario').forEach((button) => {
  button.addEventListener('click', () => {
    scenario = button.dataset.scenario;
    document.querySelectorAll('.scenario').forEach((b) => b.classList.toggle('active', b === button));
  });
});
const errorBox = document.getElementById('error');
const resultBox = document.getElementById('result');
const scoreEl = document.getElementById('score');
const scoreTitle = document.getElementById('score-title');
const gauge = document.getElementById('gauge');
const verdict = document.getElementById('verdict');
const checksBox = document.getElementById('checks');
const stamp = document.getElementById('stamp');

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[char]));
}

function render(report) {
  const score = report.summary.score;
  scoreEl.textContent = String(score);
  scoreTitle.textContent = `Compliance score · ${report.summary.passed}/${report.summary.total} passed`;
  gauge.className = 'gauge ' + (score === 100 ? 'good' : score >= 70 ? 'mid' : 'bad');

  verdict.className = 'verdict ' + (report.exit_code === 0 ? 'good' : 'bad');
  verdict.textContent = report.summary.critical
    ? 'CRITICAL: .kiro is ignored by .gitignore. Fix the red line before submitting.'
    : report.exit_code === 0
      ? 'All checks passed. This repository is submission-ready for Kiroween 2026.'
      : 'Some checks failed. Review the findings below before submitting.';

  checksBox.innerHTML = report.checks.map((check) => `
    <div class="check ${escapeHtml(check.status)}">
      <div class="check-head">
        <span class="symbol">${{ pass: '✔', fail: '✖', warn: '!' }[check.status]}</span>
        <span class="title">${escapeHtml(check.title)}</span>
        <span class="tag">${escapeHtml(check.severity)}</span>
      </div>
      <p class="detail">${escapeHtml(check.detail)}</p>
      ${check.remediation ? `<p class="remediation">→ ${escapeHtml(check.remediation)}</p>` : ''}
    </div>
  `).join('');

  stamp.textContent = `Scanned ${report.target} at ${report.generated_at}`;
  resultBox.classList.remove('hidden');
}

async function runScan() {
  errorBox.textContent = '';
  scanButton.disabled = true;
  scanButton.textContent = 'Scanning…';
  try {
    const response = await fetch('/api/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scenario }),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || `HTTP ${response.status}`);
    render(payload);
  } catch (error) {
    errorBox.textContent = `Scan failed: ${error.message}`;
  } finally {
    scanButton.disabled = false;
    scanButton.textContent = 'Run audit';
  }
}

scanButton.addEventListener('click', runScan);
targetInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') runScan();
});
