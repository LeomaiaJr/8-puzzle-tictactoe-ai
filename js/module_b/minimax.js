/*
 * minimax.js — adversarial search for Tic-Tac-Toe.
 *
 *   minimax    — full Minimax search tree.
 *   alphabeta  — Minimax + alpha-beta pruning (same move, fewer nodes).
 *
 * Terminal evaluation is +10 (AI wins), -10 (AI loses), 0 (draw), with the
 * search depth subtracted/added so the AI prefers the quickest win and the
 * slowest loss. Both functions return a node counter so pruning efficiency
 * can be measured: pruning% = (1 - alphabetaNodes / minimaxNodes) x 100.
 */
(function (root) {
  'use strict';
  var App = root.App || (root.App = {});
  var T = App.TicTacToe;
  var Evaluation = App.Evaluation;
  var util = App.util;

  var WIN = 10;

  // Recursive value of `board` with `current` to move. `counter.nodes` counts
  // every node visited so the two strategies can be compared.
  function value(board, size, k, aiPlayer, current, depth, depthLimit, useAB, alpha, beta, counter) {
    counter.nodes++;
    var w = T.winner(board, size, k);
    if (w !== null) {
      if (w === aiPlayer) return WIN - depth;
      if (w === T.other(aiPlayer)) return -WIN + depth;
      return 0; // draw
    }
    if (depth >= depthLimit) {
      return Evaluation.heuristic(board, size, k, aiPlayer);
    }

    var moves = T.availableMoves(board);
    var i, s;
    if (current === aiPlayer) {
      var best = -Infinity;
      for (i = 0; i < moves.length; i++) {
        board[moves[i]] = current;
        s = value(board, size, k, aiPlayer, T.other(current), depth + 1, depthLimit, useAB, alpha, beta, counter);
        board[moves[i]] = 0;
        if (s > best) best = s;
        if (useAB) {
          if (best > alpha) alpha = best;
          if (beta <= alpha) break; // beta cut-off
        }
      }
      return best;
    } else {
      var worst = Infinity;
      for (i = 0; i < moves.length; i++) {
        board[moves[i]] = current;
        s = value(board, size, k, aiPlayer, T.other(current), depth + 1, depthLimit, useAB, alpha, beta, counter);
        board[moves[i]] = 0;
        if (s < worst) worst = s;
        if (useAB) {
          if (worst < beta) beta = worst;
          if (beta <= alpha) break; // alpha cut-off
        }
      }
      return worst;
    }
  }

  // Choose the best move for `aiPlayer`. Returns {move, score, nodes, timeMs}.
  function decide(board, aiPlayer, size, k, depthLimit, useAB) {
    size = size || Math.round(Math.sqrt(board.length));
    k = k || T.defaultK(size);
    depthLimit = depthLimit || size * size; // 3x3 -> full search to terminal
    var counter = { nodes: 0 };
    var t0 = util.now();
    var moves = T.availableMoves(board);
    var bestScore = -Infinity;
    var bestMove = moves.length ? moves[0] : -1;
    var alpha = -Infinity, beta = Infinity;

    for (var i = 0; i < moves.length; i++) {
      board[moves[i]] = aiPlayer;
      var s = value(board, size, k, aiPlayer, T.other(aiPlayer), 1, depthLimit, useAB, alpha, beta, counter);
      board[moves[i]] = 0;
      if (s > bestScore) { bestScore = s; bestMove = moves[i]; }
      if (useAB && bestScore > alpha) alpha = bestScore; // beta stays +inf at root
    }

    return {
      move: bestMove,
      score: bestScore,
      nodes: counter.nodes,
      timeMs: util.now() - t0,
      depthLimit: depthLimit
    };
  }

  var Minimax = {
    WIN: WIN,
    decide: decide,
    minimax: function (board, aiPlayer, size, k, depthLimit) {
      return decide(board, aiPlayer, size, k, depthLimit, false);
    },
    alphabeta: function (board, aiPlayer, size, k, depthLimit) {
      return decide(board, aiPlayer, size, k, depthLimit, true);
    },
    // Pruning efficiency for the SAME decision: runs both and compares nodes.
    pruningReport: function (board, aiPlayer, size, k, depthLimit) {
      var mm = this.minimax(board.slice(), aiPlayer, size, k, depthLimit);
      var ab = this.alphabeta(board.slice(), aiPlayer, size, k, depthLimit);
      return {
        minimaxNodes: mm.nodes,
        alphabetaNodes: ab.nodes,
        pruning: mm.nodes ? (1 - ab.nodes / mm.nodes) * 100 : 0,
        move: ab.move,
        timeMs: ab.timeMs
      };
    }
  };

  App.Minimax = Minimax;
})(typeof window !== 'undefined' ? window : globalThis);
