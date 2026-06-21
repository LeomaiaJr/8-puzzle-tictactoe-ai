/*
 * run-tests.cjs — runs the browser test suites in Node (no framework needed).
 * Loads the pure source + tests against globalThis via vm, then prints results
 * and exits non-zero on any failure. Usage: node tools/run-tests.cjs
 */
'use strict';
var fs = require('fs');
var vm = require('vm');
var path = require('path');

function load(rel) {
  vm.runInThisContext(fs.readFileSync(path.join(__dirname, '..', rel), 'utf8'), { filename: rel });
}

[
  'js/shared/namespace.js',
  'js/module_a/heuristics.js',
  'js/module_a/puzzle-model.js',
  'js/module_a/solvers.js',
  'js/module_b/game-model.js',
  'js/module_b/evaluation.js',
  'js/module_b/minimax.js',
  'tests/test-framework.js',
  'tests/puzzle.test.js',
  'tests/tictactoe.test.js'
].forEach(load);

var summary = globalThis.App.Test.run();
summary.results.forEach(function (suite) {
  console.log('\n  ' + suite.name);
  suite.tests.forEach(function (t) {
    console.log('    ' + (t.ok ? '✓' : '✗') + ' ' + t.name +
      (t.ok ? '' : '\n        → ' + t.error));
  });
});

console.log('\n' + (summary.failed ? '✗' : '✓') + ' ' +
  summary.passed + '/' + summary.total + ' passed, ' + summary.failed + ' failed.\n');
process.exit(summary.failed ? 1 : 0);
