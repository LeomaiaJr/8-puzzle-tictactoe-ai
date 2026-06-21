/*
 * tictactoe.test.js — Module B tests: rules, Minimax and Alpha-Beta
 * (>= 3 tests per algorithm).
 */
(function (root) {
  'use strict';
  var App = root.App;
  var T = App.TicTacToe;
  var MM = App.Minimax;

  var X = T.X, O = T.O;

  describe('TicTacToe rules', function () {
    it('detects a row win', function () {
      eq(T.winner([X, X, X, 0, O, 0, O, 0, 0], 3, 3), X);
    });
    it('detects a column and diagonal win', function () {
      eq(T.winner([O, X, 0, O, X, 0, O, 0, 0], 3, 3), O, 'column');
      eq(T.winner([X, O, 0, 0, X, O, 0, 0, X], 3, 3), X, 'diagonal');
    });
    it('reports draw on a full board and null while ongoing', function () {
      eq(T.winner([X, O, X, X, O, O, O, X, X], 3, 3), 0, 'draw');
      assert(T.winner(T.empty(3), 3, 3) === null, 'empty board is ongoing');
    });
    it('lists available moves', function () {
      arrEq(T.availableMoves([X, 0, O, 0, 0, 0, 0, 0, 0]), [1, 3, 4, 5, 6, 7, 8]);
    });
  });

  describe('Minimax', function () {
    it('draws from an empty board with perfect play (score 0)', function () {
      eq(MM.minimax(T.empty(3), X, 3, 3, 9).score, 0);
    });
    it('takes an immediate winning move', function () {
      // X has 0,1; playing 2 wins.
      eq(MM.minimax([X, X, 0, O, O, 0, 0, 0, 0], X, 3, 3, 9).move, 2);
    });
    it('blocks an immediate losing threat', function () {
      // O threatens to complete the top row at 2; X must block at 2.
      eq(MM.minimax([O, O, 0, 0, X, 0, 0, 0, 0], X, 3, 3, 9).move, 2);
    });
    it('never reports a losing value from the start', function () {
      assert(MM.minimax(T.empty(3), X, 3, 3, 9).score >= 0);
    });
  });

  describe('Alpha-Beta', function () {
    it('returns the same value as Minimax', function () {
      var b = [X, 0, 0, 0, O, 0, 0, 0, 0];
      eq(MM.alphabeta(b.slice(), O, 3, 3, 9).score, MM.minimax(b.slice(), O, 3, 3, 9).score);
    });
    it('takes the same winning move as Minimax', function () {
      eq(MM.alphabeta([X, X, 0, O, O, 0, 0, 0, 0], X, 3, 3, 9).move, 2);
    });
    it('explores strictly fewer nodes than Minimax on the empty board', function () {
      var mm = MM.minimax(T.empty(3), X, 3, 3, 9);
      var ab = MM.alphabeta(T.empty(3), X, 3, 3, 9);
      assert(ab.nodes < mm.nodes, 'alpha-beta should prune (' + ab.nodes + ' < ' + mm.nodes + ')');
    });
    it('reports a pruning rate between 0 and 100 percent', function () {
      var rep = MM.pruningReport(T.empty(3), X, 3, 3, 9);
      assert(rep.pruning > 0 && rep.pruning < 100, 'pruning% in range');
    });
  });
})(typeof window !== 'undefined' ? window : globalThis);
