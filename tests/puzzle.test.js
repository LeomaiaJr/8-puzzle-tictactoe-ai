/*
 * puzzle.test.js — Module A tests: heuristics, model, and all five solvers
 * (>= 3 tests per algorithm). Uses the assignment's standardized test puzzle.
 */
(function (root) {
  'use strict';
  var App = root.App;
  var M = App.PuzzleModel;
  var H = App.Heuristics;
  var S = App.Solvers;

  var TEST = M.matrixToFlat([[8, 1, 3], [4, 0, 2], [7, 6, 5]]); // optimal depth 14
  var GOAL = M.goal(3);
  var ONE_MOVE = M.matrixToFlat([[1, 2, 3], [4, 5, 6], [7, 0, 8]]); // blank<->8: 1 move

  // Verify a returned solution is a contiguous slide sequence ending at the goal.
  function pathIsValid(result, start) {
    if (!result.found) return false;
    if (!App.util.arraysEqual(result.path[0], start)) return false;
    if (!M.isGoal(result.path[result.path.length - 1])) return false;
    for (var i = 1; i < result.path.length; i++) {
      var nbrs = M.neighbors(result.path[i - 1]);
      var ok = nbrs.some(function (nb) { return App.util.arraysEqual(nb.state, result.path[i]); });
      if (!ok) return false;
    }
    return result.solutionLength === result.path.length - 1;
  }

  describe('Heuristics', function () {
    it('manhattan of the goal is 0', function () { eq(H.manhattan(GOAL), 0); });
    it('misplaced of the goal is 0', function () { eq(H.misplaced(GOAL), 0); });
    it('manhattan never overestimates optimal cost (admissible)', function () {
      var opt = S.astar(TEST.slice()).solutionLength; // 14
      assert(H.manhattan(TEST) <= opt, 'manhattan must be <= optimal cost');
      assert(H.misplaced(TEST) <= opt, 'misplaced must be <= optimal cost');
    });
  });

  describe('PuzzleModel', function () {
    it('detects the goal state', function () { assert(M.isGoal(GOAL)); assert(!M.isGoal(TEST)); });
    it('classifies solvability correctly', function () {
      assert(M.isSolvable(TEST), 'test puzzle is solvable');
      assert(!M.isSolvable(M.matrixToFlat([[1, 2, 3], [4, 5, 6], [8, 7, 0]])), 'swapped pair is unsolvable');
    });
    it('shuffle always produces a solvable state', function () {
      for (var i = 0; i < 25; i++) assert(M.isSolvable(M.shuffle(3)), 'shuffle #' + i);
    });
    it('slideTile rejects non-adjacent moves', function () {
      assert(M.slideTile(GOAL, 1) === null, 'tile 1 is not next to blank in goal');
    });
  });

  function solverSuite(key, label, optimal) {
    describe(label, function () {
      it('solves the standardized puzzle', function () {
        var r = S.run(key, TEST.slice());
        assert(r.found, 'should find a solution');
        if (optimal) eq(r.solutionLength, 14, label + ' optimal length');
        else assert(r.solutionLength >= 14, label + ' length >= optimal');
      });
      it('returns a valid contiguous path to the goal', function () {
        assert(pathIsValid(S.run(key, TEST.slice()), TEST), label + ' path invalid');
      });
      it('returns length 0 when already solved', function () {
        var r = S.run(key, GOAL.slice());
        assert(r.found && r.solutionLength === 0, 'already-solved should be 0 moves');
      });
      it('solves a one-move puzzle', function () {
        var r = S.run(key, ONE_MOVE.slice());
        assert(r.found && r.solutionLength === (optimal ? 1 : r.solutionLength), label + ' one-move');
      });
    });
  }

  solverSuite('bfs', 'Solver: BFS', true);
  solverSuite('dijkstra', 'Solver: Dijkstra', true);
  solverSuite('astar', 'Solver: A*', true);
  solverSuite('greedy', 'Solver: Greedy', false);
  solverSuite('ida', 'Solver: IDA*', true);

  describe('Heuristic search efficiency', function () {
    it('A* expands far fewer nodes than BFS', function () {
      var bfs = S.bfs(TEST.slice());
      var astar = S.astar(TEST.slice());
      assert(astar.nodesExpanded < bfs.nodesExpanded, 'A* should expand fewer nodes than BFS');
    });
    it('A* and Dijkstra agree on optimal length', function () {
      eq(S.astar(TEST.slice()).solutionLength, S.dijkstra(TEST.slice()).solutionLength);
    });
  });
})(typeof window !== 'undefined' ? window : globalThis);
