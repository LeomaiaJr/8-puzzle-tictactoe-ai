/*
 * game-model.js — pure Tic-Tac-Toe rules for an N x N board with a configurable
 * k-in-a-row win condition. Defaults: 3x3 needs 3-in-a-row; the generalization
 * extra credit uses 4x4 needing 4-in-a-row.
 *
 * Board: flat array of length size*size. Cells: 0 empty, 1 = X, 2 = O.
 */
(function (root) {
  'use strict';
  var App = root.App || (root.App = {});

  var X = 1, O = 2;
  var lineCache = {};

  function defaultK(size) { return size <= 3 ? 3 : 4; }

  // All winning lines (index windows of length k) for a size/k board.
  function winLines(size, k) {
    var ck = size + 'x' + k;
    if (lineCache[ck]) return lineCache[ck];
    var lines = [];
    var r, c, i, win;

    // Horizontal
    for (r = 0; r < size; r++) {
      for (c = 0; c + k <= size; c++) {
        win = [];
        for (i = 0; i < k; i++) win.push(r * size + (c + i));
        lines.push(win);
      }
    }
    // Vertical
    for (c = 0; c < size; c++) {
      for (r = 0; r + k <= size; r++) {
        win = [];
        for (i = 0; i < k; i++) win.push((r + i) * size + c);
        lines.push(win);
      }
    }
    // Diagonal down-right
    for (r = 0; r + k <= size; r++) {
      for (c = 0; c + k <= size; c++) {
        win = [];
        for (i = 0; i < k; i++) win.push((r + i) * size + (c + i));
        lines.push(win);
      }
    }
    // Diagonal down-left
    for (r = 0; r + k <= size; r++) {
      for (c = k - 1; c < size; c++) {
        win = [];
        for (i = 0; i < k; i++) win.push((r + i) * size + (c - i));
        lines.push(win);
      }
    }
    lineCache[ck] = lines;
    return lines;
  }

  var TicTacToe = {
    X: X,
    O: O,
    defaultK: defaultK,
    winLines: winLines,

    empty: function (size) {
      var n = size * size, b = [];
      for (var i = 0; i < n; i++) b.push(0);
      return b;
    },

    other: function (player) { return player === X ? O : X; },
    symbol: function (player) { return player === X ? 'X' : (player === O ? 'O' : ''); },

    availableMoves: function (board) {
      var m = [];
      for (var i = 0; i < board.length; i++) if (board[i] === 0) m.push(i);
      return m;
    },

    isFull: function (board) {
      for (var i = 0; i < board.length; i++) if (board[i] === 0) return false;
      return true;
    },

    // Returns the winning line [indices] or null (used to highlight the win).
    winningLine: function (board, size, k) {
      k = k || defaultK(size);
      var lines = winLines(size, k);
      for (var l = 0; l < lines.length; l++) {
        var ln = lines[l];
        var first = board[ln[0]];
        if (first === 0) continue;
        var all = true;
        for (var i = 1; i < ln.length; i++) {
          if (board[ln[i]] !== first) { all = false; break; }
        }
        if (all) return ln;
      }
      return null;
    },

    // 1 or 2 = winner, 0 = draw (full, no winner), null = game ongoing.
    winner: function (board, size, k) {
      var ln = this.winningLine(board, size, k);
      if (ln) return board[ln[0]];
      return this.isFull(board) ? 0 : null;
    }
  };

  App.TicTacToe = TicTacToe;
})(typeof window !== 'undefined' ? window : globalThis);
