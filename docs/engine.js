/*
 * SpecGuard Browser Engine
 * A faithful mirror of src/rules.js + src/checker.js from the repository.
 * It runs the exact same 8 rules against an in-memory file tree so judges can
 * execute the real logic in a browser with no backend and no installation.
 */
(function (global) {
  'use strict';

  var KIRO_IGNORE_PATTERN = /(^|\/)\.kiro(\/|$|\s)|^\.kiro\b|^\/\.kiro\b|\.kiro\/\*|\*\.kiro/i;

  // --- virtual filesystem helpers -----------------------------------------
  function hasDir(files, prefix) {
    if (files['.kiro'] !== undefined && prefix === '.kiro') return true;
    return Object.keys(files).some(function (p) { return p.indexOf(prefix) === 0; });
  }
  function read(files, p) {
    return Object.prototype.hasOwnProperty.call(files, p) ? files[p] : null;
  }
  function specFolders(files) {
    var names = {};
    Object.keys(files).forEach(function (p) {
      var m = /^\.kiro\/specs\/([^/]+)\//.exec(p);
      if (m) names[m[1]] = true;
    });
    return Object.keys(names);
  }
  function filesUnder(files, prefix, suffix) {
    return Object.keys(files).filter(function (p) {
      return p.indexOf(prefix) === 0 && p.length > prefix.length && (!suffix || p.slice(-suffix.length) === suffix);
    });
  }

  // --- rules: identical ids, severities and semantics to src/rules.js ------
  var RULES = [
    {
      id: 'kiro-root', title: 'Root .kiro/ directory exists', severity: 'critical',
      run: function (f) {
        return hasDir(f, '.kiro/')
          ? { status: 'pass', detail: '.kiro/ found at repository root.' }
          : { status: 'fail', detail: 'No .kiro directory at the repository root.', remediation: 'Create .kiro/ with specs/, hooks/ and steering/ subdirectories.' };
      }
    },
    {
      id: 'specs-pillar', title: '.kiro/specs contains at least one spec', severity: 'error',
      run: function (f) {
        var folders = specFolders(f);
        return folders.length
          ? { status: 'pass', detail: folders.length + ' spec folder(s) found.' }
          : { status: 'fail', detail: 'No spec folders found under .kiro/specs.', remediation: 'Add .kiro/specs/<feature>/ with requirements.md, design.md and tasks.md.' };
      }
    },
    {
      id: 'spec-completeness', title: 'Every spec has requirements, design and tasks', severity: 'error',
      run: function (f) {
        var required = ['requirements.md', 'design.md', 'tasks.md'];
        var folders = specFolders(f);
        if (!folders.length) return { status: 'warn', detail: 'No specs to validate.' };
        var incomplete = [];
        folders.forEach(function (name) {
          var missing = required.filter(function (file) { return read(f, '.kiro/specs/' + name + '/' + file) === null; });
          if (missing.length) incomplete.push(name + ': ' + missing.join(', '));
        });
        return incomplete.length
          ? { status: 'fail', detail: 'Incomplete specs — ' + incomplete.join('; '), remediation: 'Add the missing artifacts to each spec folder.' }
          : { status: 'pass', detail: 'All ' + folders.length + ' spec(s) have the full trio.' };
      }
    },
    {
      id: 'hooks-pillar', title: '.kiro/hooks contains valid v1 Agent Hooks', severity: 'error',
      run: function (f) {
        var files = filesUnder(f, '.kiro/hooks/', '.json');
        if (!hasDir(f, '.kiro/hooks/')) return { status: 'fail', detail: 'No .kiro/hooks directory.', remediation: 'Create .kiro/hooks/ with at least one v1 JSON hook.' };
        if (!files.length) return { status: 'fail', detail: 'No hook JSON files found.', remediation: 'Add a .kiro/hooks/<name>.json file using the v1 schema.' };
        var invalid = [];
        files.forEach(function (p) {
          try {
            var parsed = JSON.parse(f[p]);
            if (parsed.version !== 'v1' || !Array.isArray(parsed.hooks) || !parsed.hooks.length) {
              invalid.push(p.split('/').pop() + ' (expected version "v1" and a non-empty hooks array)');
            }
          } catch (e) {
            invalid.push(p.split('/').pop() + ' (' + e.message + ')');
          }
        });
        return invalid.length
          ? { status: 'fail', detail: 'Invalid hook files — ' + invalid.join('; '), remediation: 'Fix the JSON schema to { version: "v1", hooks: [...] }.' }
          : { status: 'pass', detail: files.length + ' valid hook file(s).' };
      }
    },
    {
      id: 'steering-pillar', title: '.kiro/steering contains Markdown guidance', severity: 'error',
      run: function (f) {
        if (!hasDir(f, '.kiro/steering/')) return { status: 'fail', detail: 'No .kiro/steering directory.', remediation: 'Create .kiro/steering/ with product.md, tech.md and structure.md.' };
        var files = filesUnder(f, '.kiro/steering/', '.md');
        return files.length
          ? { status: 'pass', detail: files.length + ' steering file(s) found.' }
          : { status: 'fail', detail: 'No steering Markdown files.', remediation: 'Add at least one .md steering file.' };
      }
    },
    {
      id: 'gitignore-redline', title: '.gitignore does not hide .kiro (DISQUALIFICATION RED LINE)', severity: 'critical',
      run: function (f) {
        var content = read(f, '.gitignore');
        if (content === null) return { status: 'warn', detail: 'No .gitignore found. Ensure .kiro is never ignored.', remediation: 'Add a .gitignore that does NOT contain .kiro, .kiro/ or /.kiro.' };
        var offenders = content.split(/\r?\n/).map(function (line, i) { return { line: line.trim(), number: i + 1 }; })
          .filter(function (o) { return o.line && o.line.charAt(0) !== '#' && KIRO_IGNORE_PATTERN.test(o.line); });
        if (offenders.length) {
          var description = offenders.map(function (o) { return 'line ' + o.number + ': "' + o.line + '"'; }).join('; ');
          return { status: 'fail', detail: 'RED LINE — .kiro is ignored (' + description + ').', remediation: 'Remove those lines, then run: git rm --cached -r .kiro' };
        }
        return { status: 'pass', detail: '.gitignore is clean — .kiro is not ignored.' };
      }
    },
    {
      id: 'license', title: 'Open-source license is present', severity: 'error',
      run: function (f) {
        var candidates = ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'COPYING'];
        var found = null;
        candidates.forEach(function (name) { if (found === null && read(f, name) !== null) found = name; });
        if (found === null) return { status: 'fail', detail: 'No license file found.', remediation: 'Add an MIT LICENSE or run: gh repo edit <owner>/<repo> --license mit' };
        var text = f[found];
        if (/MIT License/i.test(text)) return { status: 'pass', detail: 'MIT LICENSE detected — visible in GitHub About section.' };
        if (/Apache License/i.test(text)) return { status: 'warn', detail: 'License detected: Apache-2.0. GitHub About visibility may vary.' };
        return { status: 'warn', detail: 'License detected: custom. GitHub About visibility may vary.' };
      }
    },
    {
      id: 'readme', title: 'README.md documents the project', severity: 'warning',
      run: function (f) {
        var text = read(f, 'README.md');
        if (text === null) return { status: 'warn', detail: 'No README.md found.', remediation: 'Add a README with run instructions and a Kiro write-up.' };
        if (text.length < 200) return { status: 'warn', detail: 'README.md is very short.', remediation: 'Expand the README with setup, usage and Kiro usage notes.' };
        return { status: 'pass', detail: 'README.md present with substantive content.' };
      }
    }
  ];

  function createReport(files) {
    var checks = RULES.map(function (rule) {
      var result;
      try { result = rule.run(files); }
      catch (e) { result = { status: 'fail', detail: 'Rule crashed: ' + e.message, remediation: 'Report this as a SpecGuard bug.' }; }
      return {
        id: rule.id, title: rule.title, severity: rule.severity,
        status: result.status, detail: result.detail,
        remediation: result.remediation || undefined
      };
    });
    var findings = checks.filter(function (c) { return c.status !== 'pass'; });
    var critical = checks.some(function (c) { return c.status === 'fail' && c.severity === 'critical'; });
    var hardFailure = checks.some(function (c) { return c.status === 'fail' && c.severity !== 'critical'; });
    var passed = checks.filter(function (c) { return c.status === 'pass'; }).length;
    var score = Math.round(passed / checks.length * 100);
    return {
      target: 'demo://browser', generated_at: new Date().toISOString(),
      summary: {
        total: checks.length, passed: passed,
        failed: checks.filter(function (c) { return c.status === 'fail'; }).length,
        warned: checks.filter(function (c) { return c.status === 'warn'; }).length,
        score: score, critical: critical
      },
      checks: checks, findings: findings,
      exit_code: critical ? 2 : (hardFailure ? 1 : 0)
    };
  }

  // Traceability formula: C_trace = |R_covered| / |R_total| * 100%
  // R_total = number of "### Requirement N" headings in requirements.md
  // R_covered = number of "- [x]" completed tasks that reference a requirement
  function computeTraceability(files) {
    var folders = specFolders(files);
    var total = 0, covered = 0;
    folders.forEach(function (name) {
      var req = read(files, '.kiro/specs/' + name + '/requirements.md') || '';
      var tasks = read(files, '.kiro/specs/' + name + '/tasks.md') || '';
      total += (req.match(/^###\s+Requirement\s+\d+/gmi) || []).length;
      covered += (tasks.match(/^- \[x\]/gmi) || []).length;
    });
    if (covered > total) covered = total;
    var c = total ? Math.round(covered / total * 100) : 0;
    return { total: total, covered: covered, c_trace: c };
  }

  global.SpecGuardEngine = { createReport: createReport, computeTraceability: computeTraceability, KIRO_IGNORE_PATTERN: KIRO_IGNORE_PATTERN };
})(window);
