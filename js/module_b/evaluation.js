/*
 * evaluation.js — heuristic board evaluation for depth-limited search.
 *
 * On the 3x3 board the game tree is small enough to search to terminal states,
 * so the evaluation returns exactly +10 / -10 / 0 there. For the larger 4x4
 * board (generalization extra credit) the full tree is intractable, so search
 * is depth-limited and this line-counting heuristic scores non-terminal boards.
 */
(function (root) {
  'use strict';
  var App = root.App || (root.App = {});
  var T = App.TicTacToe;

  // Weight of having `count` of your own marks in an otherwise-open line.
  function lineWeight(count) {
    if (count <= 0) return 0;
    return Math.pow(10, count - 1); // 1, 10, 100, 1000, ...
  }

  var Evaluation = {
    // Heuristic score from `aiPlayer`'s perspective for a non-terminal board.
    heuristic: function (board, size, k, aiPlayer) {
      var opp = T.other(aiPlayer);
      var lines = T.winLines(size, k);
      var score = 0;
      for (var l = 0; l < lines.length; l++) {
        var ln = lines[l];
        var ai = 0, op = 0;
        for (var i = 0; i < ln.length; i++) {
          var v = board[ln[i]];
          if (v === aiPlayer) ai++;
          else if (v === opp) op++;
        }
        if (ai > 0 && op === 0) score += lineWeight(ai);
        else if (op > 0 && ai === 0) score -= lineWeight(op);
        // mixed or empty lines contribute nothing
      }
      // Squash into (-5, 5) so the heuristic is always smaller in magnitude than
      // a real terminal score (>= 6 within the 4x4 depth limit). This guarantees
      // a forced win/loss always dominates a heuristic estimate in the backup.
      return 5 * Math.tanh(score / 250);
    }
  };

  App.Evaluation = Evaluation;
})(typeof window !== 'undefined' ? window : globalThis);
