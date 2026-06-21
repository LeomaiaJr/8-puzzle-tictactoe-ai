/*
 * solvers.js — five independent N-puzzle solvers, each a pure function that
 * takes a start state and returns a normalized result with its own
 * nodes-expanded counter so the algorithms can be compared empirically.
 *
 *   bfs      Breadth-first search   (blind, optimal for unit cost)
 *   ucs      Dijkstra / uniform-cost(optimal; behaves like BFS at unit cost)
 *   astar    A* with an admissible heuristic (optimal)
 *   greedy   Greedy best-first      (informed, NOT optimal)   [extra credit]
 *   ida      Iterative-deepening A* (optimal, low memory)     [extra credit]
 *
 * Result shape:
 *   { algorithm, optimal, found, aborted, path:[state…], moves:[tile…],
 *     nodesExpanded, solutionLength, timeMs }
 *
 * "Nodes expanded" counts states removed from the frontier and expanded
 * (for IDA*, states visited during the bounded DFS, re-counting re-expansions).
 */
(function (root) {
  'use strict';
  var App = root.App || (root.App = {});
  var M = App.PuzzleModel;
  var H = App.Heuristics;
  var util = App.util;
  var MinHeap = App.MinHeap;

  var DEFAULT_CAP = 300000;

  function key(state) { return state.join(','); }

  function trivial(name, start, optimal) {
    return {
      algorithm: name, optimal: optimal, found: true, aborted: false,
      path: [start.slice()], moves: [], nodesExpanded: 0,
      solutionLength: 0, timeMs: 0
    };
  }

  function done(name, start, optimal, t0) {
    var r = trivial(name, start, optimal);
    r.timeMs = util.now() - t0;
    return r;
  }

  function fail(name, optimal, expanded, t0, aborted) {
    return {
      algorithm: name, optimal: optimal, found: false, aborted: !!aborted,
      path: null, moves: [], nodesExpanded: expanded,
      solutionLength: null, timeMs: util.now() - t0
    };
  }

  function reconstruct(stateByKey, cameFrom, tileFrom, goalKey) {
    var path = [], moves = [];
    var k = goalKey;
    while (k !== null && k !== undefined) {
      path.push(stateByKey[k]);
      if (tileFrom[k] != null) moves.push(tileFrom[k]);
      k = cameFrom[k];
    }
    path.reverse(); moves.reverse();
    return { path: path, moves: moves };
  }

  /* ----------------------------------------------------------------- BFS */
  function bfs(start, opts) {
    opts = opts || {};
    var cap = opts.maxNodes || DEFAULT_CAP;
    var t0 = util.now();
    if (M.isGoal(start)) return done('BFS', start, true, t0);

    var startKey = key(start);
    var cameFrom = {}, tileFrom = {}, stateByKey = {};
    cameFrom[startKey] = null; stateByKey[startKey] = start;
    var visited = Object.create(null); visited[startKey] = true;
    var queue = [start], head = 0, expanded = 0;

    while (head < queue.length) {
      var cur = queue[head++];
      expanded++;
      var nbrs = M.neighbors(cur);
      var ck = key(cur);
      for (var i = 0; i < nbrs.length; i++) {
        var nb = nbrs[i];
        var k = key(nb.state);
        if (visited[k]) continue;
        visited[k] = true;
        cameFrom[k] = ck; tileFrom[k] = nb.tile; stateByKey[k] = nb.state;
        if (M.isGoal(nb.state)) {
          var rc = reconstruct(stateByKey, cameFrom, tileFrom, k);
          return {
            algorithm: 'BFS', optimal: true, found: true, aborted: false,
            path: rc.path, moves: rc.moves, nodesExpanded: expanded,
            solutionLength: rc.moves.length, timeMs: util.now() - t0
          };
        }
        queue.push(nb.state);
      }
      if (expanded >= cap) return fail('BFS', true, expanded, t0, true);
    }
    return fail('BFS', true, expanded, t0, false);
  }

  /* --------------------------------------------- best-first family (PQ) */
  function bestFirst(name, start, opts, priorityFn, optimal) {
    opts = opts || {};
    var cap = opts.maxNodes || DEFAULT_CAP;
    var h = opts.heuristic || H.manhattan;
    var t0 = util.now();
    if (M.isGoal(start)) return done(name, start, optimal, t0);

    var startKey = key(start);
    var gScore = Object.create(null);
    var cameFrom = {}, tileFrom = {}, stateByKey = {};
    var closed = Object.create(null);
    gScore[startKey] = 0; cameFrom[startKey] = null; stateByKey[startKey] = start;

    var heap = new MinHeap(function (a, b) {
      if (a.priority !== b.priority) return a.priority - b.priority;
      return b.g - a.g; // tie-break: prefer deeper (larger g / smaller h)
    });
    var sh = h(start);
    heap.push({ key: startKey, g: 0, priority: priorityFn(0, sh) });
    var expanded = 0;

    while (!heap.isEmpty()) {
      var node = heap.pop();
      if (closed[node.key]) continue;
      if (node.g > gScore[node.key]) continue; // stale entry
      closed[node.key] = true;
      expanded++;

      var state = stateByKey[node.key];
      if (M.isGoal(state)) {
        var rc = reconstruct(stateByKey, cameFrom, tileFrom, node.key);
        return {
          algorithm: name, optimal: optimal, found: true, aborted: false,
          path: rc.path, moves: rc.moves, nodesExpanded: expanded,
          solutionLength: rc.moves.length, timeMs: util.now() - t0
        };
      }

      var nbrs = M.neighbors(state);
      for (var i = 0; i < nbrs.length; i++) {
        var nb = nbrs[i];
        var k = key(nb.state);
        if (closed[k]) continue;
        var ng = node.g + 1;
        if (gScore[k] === undefined || ng < gScore[k]) {
          gScore[k] = ng;
          cameFrom[k] = node.key; tileFrom[k] = nb.tile; stateByKey[k] = nb.state;
          var hh = h(nb.state);
          heap.push({ key: k, g: ng, priority: priorityFn(ng, hh) });
        }
      }
      if (expanded >= cap) return fail(name, optimal, expanded, t0, true);
    }
    return fail(name, optimal, expanded, t0, false);
  }

  function ucs(start, opts) {
    return bestFirst('Dijkstra', start, opts, function (g) { return g; }, true);
  }
  function astar(start, opts) {
    return bestFirst('A*', start, opts, function (g, h) { return g + h; }, true);
  }
  function greedy(start, opts) {
    return bestFirst('Greedy', start, opts, function (g, h) { return h; }, false);
  }

  /* --------------------------------------------------------------- IDA* */
  function idaStar(start, opts) {
    opts = opts || {};
    var cap = opts.maxNodes || DEFAULT_CAP;
    var h = opts.heuristic || H.manhattan;
    var t0 = util.now();
    if (M.isGoal(start)) return done('IDA*', start, true, t0);

    var threshold = h(start);
    var pathStates = [start];
    var pathMoves = [];
    var expanded = 0;
    var aborted = false;
    var FOUND = -1;

    function search(g, bound) {
      expanded++;
      if (expanded >= cap) { aborted = true; return Infinity; }
      var state = pathStates[pathStates.length - 1];
      var f = g + h(state);
      if (f > bound) return f;
      if (M.isGoal(state)) return FOUND;

      var min = Infinity;
      var prev = pathStates.length >= 2 ? pathStates[pathStates.length - 2] : null;
      var nbrs = M.neighbors(state);
      for (var i = 0; i < nbrs.length; i++) {
        var nb = nbrs[i];
        if (prev && util.arraysEqual(nb.state, prev)) continue; // no immediate reversal
        pathStates.push(nb.state);
        pathMoves.push(nb.tile);
        var t = search(g + 1, bound);
        if (t === FOUND) return FOUND;
        if (aborted) return min;
        if (t < min) min = t;
        pathStates.pop();
        pathMoves.pop();
      }
      return min;
    }

    while (true) {
      var t = search(0, threshold);
      if (t === FOUND) {
        return {
          algorithm: 'IDA*', optimal: true, found: true, aborted: false,
          path: pathStates.slice(), moves: pathMoves.slice(),
          nodesExpanded: expanded, solutionLength: pathMoves.length,
          timeMs: util.now() - t0
        };
      }
      if (aborted) return fail('IDA*', true, expanded, t0, true);
      if (t === Infinity) return fail('IDA*', true, expanded, t0, false);
      threshold = t;
    }
  }

  /* ------------------------------------------------------------- public */
  var Solvers = {
    DEFAULT_CAP: DEFAULT_CAP,
    bfs: bfs,
    dijkstra: ucs,
    astar: astar,
    greedy: greedy,
    ida: idaStar,

    list: [
      { key: 'bfs', label: 'BFS (Blind)', informed: false, optimal: true },
      { key: 'dijkstra', label: 'Dijkstra (UCS)', informed: false, optimal: true },
      { key: 'astar', label: 'A*', informed: true, optimal: true },
      { key: 'greedy', label: 'Greedy Best-First', informed: true, optimal: false },
      { key: 'ida', label: 'IDA*', informed: true, optimal: true }
    ],

    meta: function (key) {
      return this.list.filter(function (x) { return x.key === key; })[0];
    },

    run: function (algoKey, start, opts) {
      var fn = this[algoKey === 'dijkstra' ? 'dijkstra' : algoKey];
      if (!fn) throw new Error('Unknown solver: ' + algoKey);
      return fn(start.slice(), opts || {});
    }
  };

  App.Solvers = Solvers;
})(typeof window !== 'undefined' ? window : globalThis);
