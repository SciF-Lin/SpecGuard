var activeScenario = 'compliant';

document.querySelectorAll('.scenario').forEach(function (button) {
  button.addEventListener('click', function () {
    activeScenario = button.dataset.scenario;
    document.querySelectorAll('.scenario').forEach(function (b) {
      b.classList.toggle('active', b === button);
    });
    runAudit();
  });
});

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, function (char) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
  });
}

function runAudit() {
  var files = window.SpecGuardScenarios[activeScenario];
  var report = window.SpecGuardEngine.createReport(files);
  var trace = window.SpecGuardEngine.computeTraceability(files);

  document.getElementById('score').textContent = String(report.summary.score);
  var gauge = document.getElementById('gauge');
  gauge.className = 'gauge ' + (report.summary.score === 100 ? 'good' : report.summary.score >= 70 ? 'mid' : 'bad');

  var verdict = document.getElementById('verdict');
  verdict.className = 'verdict ' + (report.exit_code === 0 ? 'good' : 'bad');
  verdict.textContent = report.summary.critical
    ? 'CRITICAL: .kiro is ignored by .gitignore. This submission would be disqualified.'
    : report.exit_code === 0
      ? 'All checks passed. This repository is submission-ready for Kiroween 2026.'
      : 'Some checks failed. Review the findings below.';

  document.getElementById('checks').innerHTML = report.checks.map(function (check) {
    var symbols = { pass: '✔', fail: '✖', warn: '!' };
    return '<div class="check ' + check.status + '">' +
      '<div class="check-head">' +
      '<span class="symbol">' + symbols[check.status] + '</span>' +
      '<span class="title">' + escapeHtml(check.title) + '</span>' +
      '<span class="tag">' + escapeHtml(check.severity) + '</span>' +
      '</div>' +
      '<p class="detail">' + escapeHtml(check.detail) + '</p>' +
      (check.remediation ? '<p class="remediation">→ ' + escapeHtml(check.remediation) + '</p>' : '') +
      '</div>';
  }).join('');

  // Traceability formula: C_trace = |R_covered| / |R_total| * 100%
  document.getElementById('r-covered').textContent = trace.covered;
  document.getElementById('r-total').textContent = trace.total;
  document.getElementById('c-trace').textContent = trace.c_trace + '%';
  document.getElementById('result').classList.remove('hidden');
}

runAudit();
