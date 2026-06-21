/*
 * run-benchmarks.js — runs the pure solvers / AI on the assignment's
 * standardized test instances in Node and prints the real numbers used in the
 * Comparative Analysis Report. The browser source files attach to globalThis,
 * so we load them with vm.runInThisContext (no build step, no duplication).
 *
 * Usage:  node tools/run-benchmarks.js
 */
'use strict';
var fs = require('fs');
var vm = require('vm');
var path = require('path');

function load(rel) {
  var code = fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
  vm.runInThisContext(code, { filename: rel });
}

[
  'js/shared/namespace.js',
  'js/module_a/heuristics.js',
  'js/module_a/puzzle-model.js',
  'js/module_a/solvers.js',
  'js/module_b/game-model.js',
  'js/module_b/evaluation.js',
  'js/module_b/minimax.js'
].forEach(load);

var App = globalThis.App;

function line() { console.log('-'.repeat(64)); }

/* ----------------------------------------------------- Module A numbers */
console.log('\n=== MODULE A — 8-puzzle standardized test instance ===');
console.log('start = [[8,1,3],[4,0,2],[7,6,5]]   goal = [[1,2,3],[4,5,6],[7,8,0]]');
var start = App.PuzzleModel.matrixToFlat([[8, 1, 3], [4, 0, 2], [7, 6, 5]]);
console.log('solvable:', App.PuzzleModel.isSolvable(start));
line();
console.log(pad('Algorithm', 20) + pad('Nodes', 12) + pad('Len', 6) + pad('Time(ms)', 12) + 'Optimal');
line();
['bfs', 'dijkstra', 'astar', 'greedy', 'ida'].forEach(function (k) {
  var r = App.Solvers.run(k, start, { heuristic: App.Heuristics.manhattan, maxNodes: 2000000 });
  console.log(
    pad(r.algorithm, 20) +
    pad(String(r.nodesExpanded), 12) +
    pad(r.found ? String(r.solutionLength) : 'X', 6) +
    pad(r.timeMs.toFixed(1), 12) +
    (r.optimal ? 'yes' : 'no') + (r.aborted ? ' (ABORTED)' : '')
  );
});

/* ----------------------------------------------------- Module B numbers */
console.log('\n=== MODULE B — Tic-Tac-Toe first move from empty board (AI = X) ===');
var G = App.TicTacToe;
var board = G.empty(3);
var mm = App.Minimax.minimax(board, G.X, 3);
var ab = App.Minimax.alphabeta(board, G.X, 3);
line();
console.log(pad('Algorithm', 20) + pad('Nodes', 14) + pad('Best move', 12) + 'Time(ms)');
line();
console.log(pad('Minimax', 20) + pad(String(mm.nodes), 14) + pad(String(mm.move), 12) + mm.timeMs.toFixed(1));
console.log(pad('Alpha-Beta', 20) + pad(String(ab.nodes), 14) + pad(String(ab.move), 12) + ab.timeMs.toFixed(1));
var pruning = (1 - ab.nodes / mm.nodes) * 100;
console.log('\nObserved pruning rate = (1 - ' + ab.nodes + '/' + mm.nodes + ') x 100 = ' +
  pruning.toFixed(1) + '%');
console.log('');

function pad(s, n) {
  s = String(s);
  while (s.length < n) s += ' ';
  return s;
}
