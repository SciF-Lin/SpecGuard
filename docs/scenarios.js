/* Deterministic in-memory project trees for the two demo scenarios. */
(function (global) {
  'use strict';

  var REQUIREMENTS = [
    '### Requirement 1: Locate and inspect a target project',
    '### Requirement 2: Verify the .kiro root and its three pillars',
    '### Requirement 3: Enforce the .gitignore red line',
    '### Requirement 4: Verify open-source license visibility',
    '### Requirement 5: Produce human and machine readable reports',
    '### Requirement 6: Offer a local web dashboard'
  ].join('\n\n');

  var TASKS_ALL = [
    '- [x] 1. Set up the zero-dependency Node.js project',
    '- [x] 2. Implement rule engine core',
    '- [x] 3. Implement reporting',
    '- [x] 4. Implement the CLI argument parser',
    '- [x] 5. Implement the web dashboard',
    '- [x] 6. Author Kiro artifacts (specs, hooks, steering)'
  ].join('\n');

  var TASKS_PARTIAL = [
    '- [x] 1. Set up the zero-dependency Node.js project',
    '- [x] 2. Implement rule engine core',
    '- [x] 3. Implement reporting',
    '- [ ] 4. Implement the CLI argument parser',
    '- [ ] 5. Implement the web dashboard',
    '- [x] 6. Author Kiro artifacts (specs, hooks, steering)'
  ].join('\n');

  var HOOK = JSON.stringify({
    version: 'v1',
    hooks: [{
      name: 'guard-gitignore-redline',
      trigger: 'PostFileSave',
      matcher: '(^|[/\\\\])\\.gitignore$',
      action: { type: 'command', command: 'node .kiro/scripts/guard-gitignore.js' }
    }]
  }, null, 2);

  function makeScenario(opts) {
    return {
      'README.md': ('# SpecGuard\n\nZero-dependency Kiroween 2026 compliance guardian.\n').repeat(20),
      'LICENSE': 'MIT License\n\nCopyright (c) 2026 SpecGuard contributors\n',
      '.gitignore': opts.gitignore,
      '.kiro/specs/specguard-cli/requirements.md': '# Requirements Document\n\n' + REQUIREMENTS + '\n',
      '.kiro/specs/specguard-cli/design.md': '# Design Document\n\nArchitecture and rule contract.\n',
      '.kiro/specs/specguard-cli/tasks.md': '# Implementation Plan\n\n' + opts.tasks + '\n',
      '.kiro/hooks/guard-gitignore-redline.json': HOOK,
      '.kiro/steering/product.md': '---\ninclusion: always\n---\n# Product Overview\n',
      '.kiro/steering/tech.md': '---\ninclusion: always\n---\n# Technology Stack\n',
      '.kiro/steering/structure.md': '---\ninclusion: always\n---\n# Project Structure\n'
    };
  }

  global.SpecGuardScenarios = {
    compliant: makeScenario({ gitignore: 'node_modules/\n.DS_Store\n', tasks: TASKS_ALL }),
    redline: makeScenario({ gitignore: 'node_modules/\n.kiro/\n', tasks: TASKS_PARTIAL })
  };
})(window);
