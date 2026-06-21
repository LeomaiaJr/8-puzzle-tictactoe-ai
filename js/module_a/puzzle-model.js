/*
 * puzzle-model.js — pure N-puzzle state logic: goal, moves, solvability and a
 * solvable shuffle. Default size is 3 (the classic 8-puzzle); size 4 (the
 * 15-puzzle) is supported for the generalization extra credit.
 *
 * State representation: a flat array of length size*size, blank encoded as 0.
 */
(function (root) {
  'use strict';
  var App = root.App || (root.App = {});
  var util = App.util;

  var PuzzleModel = {
    goal: function (size) {
      var n = size * size;
      var g = [];
      for (var i = 1; i < n; i++) g.push(i);
      g.push(0);
      return g;
    },

    isGoal: function (state) {
      var n = state.length;
      for (var i = 0; i < n - 1; i++) {
        if (state[i] !== i + 1) return false;
      }
      return state[n - 1] === 0;
    },

    blankIndex: function (state) {
      return state.indexOf(0);
    },

    // Neighbours reachable by sliding one tile into the blank.
    // Returns [{ state, tile, dir }] where `tile` is the value that moved.
    neighbors: function (state) {
      var size = Math.round(Math.sqrt(state.length));
      var bi = state.indexOf(0);
      var r = Math.floor(bi / size);
      var c = bi % size;
      var out = [];

      function add(ti, dir) {
        var next = state.slice();
        next[bi] = next[ti];
        next[ti] = 0;
        out.push({ state: next, tile: state[ti], dir: dir });
      }

      if (r > 0) add(bi - size, 'down');        // tile above slides down
      if (r < size - 1) add(bi + size, 'up');   // tile below slides up
      if (c > 0) add(bi - 1, 'right');          // tile to the left slides right
      if (c < size - 1) add(bi + 1, 'left');    // tile to the right slides left
      return out;
    },

    // Slide a specific tile value into the blank if they are adjacent.
    // Returns the new state, or null when the move is illegal (manual play).
    slideTile: function (state, tileValue) {
      var size = Math.round(Math.sqrt(state.length));
      var bi = state.indexOf(0);
      var ti = state.indexOf(tileValue);
      var br = Math.floor(bi / size), bc = bi % size;
      var tr = Math.floor(ti / size), tc = ti % size;
      var adjacent = (Math.abs(br - tr) + Math.abs(bc - tc)) === 1;
      if (!adjacent) return null;
      var next = state.slice();
      next[bi] = tileValue;
      next[ti] = 0;
      return next;
    },

    countInversions: function (state) {
      var seq = state.filter(function (v) { return v !== 0; });
      var inv = 0;
      for (var i = 0; i < seq.length; i++) {
        for (var j = i + 1; j < seq.length; j++) {
          if (seq[i] > seq[j]) inv++;
        }
      }
      return inv;
    },

    // Standard solvability test for the ordered goal (blank bottom-right).
    isSolvable: function (state) {
      var size = Math.round(Math.sqrt(state.length));
      var inv = this.countInversions(state);
      if (size % 2 === 1) {
        return inv % 2 === 0;
      }
      var blankRowFromBottom = size - Math.floor(state.indexOf(0) / size);
      return (inv + blankRowFromBottom) % 2 === 1;
    },

    // Produce a solvable, well-scrambled state by random-walking from the goal
    // (random walks are always solvable, avoiding parity edge cases).
    shuffle: function (size, steps, rng) {
      rng = rng || Math.random;
      steps = steps || size * size * 18;
      var state = this.goal(size);
      var prevBlank = -1;
      for (var s = 0; s < steps; s++) {
        var nbrs = this.neighbors(state);
        // Avoid immediately undoing the previous move for a better scramble.
        var choices = nbrs.filter(function (nb) {
          return nb.state.indexOf(0) !== prevBlank;
        });
        if (!choices.length) choices = nbrs;
        var pick = choices[Math.floor(rng() * choices.length)];
        prevBlank = state.indexOf(0);
        state = pick.state;
      }
      // Guard against the (rare) fully-solved scramble.
      if (this.isGoal(state)) return this.shuffle(size, steps, rng);
      return state;
    },

    matrixToFlat: function (matrix) {
      var flat = [];
      for (var r = 0; r < matrix.length; r++) {
        for (var c = 0; c < matrix[r].length; c++) flat.push(matrix[r][c]);
      }
      return flat;
    },

    flatToMatrix: function (state) {
      var size = Math.round(Math.sqrt(state.length));
      var m = [];
      for (var r = 0; r < size; r++) m.push(state.slice(r * size, r * size + size));
      return m;
    }
  };

  App.PuzzleModel = PuzzleModel;
})(typeof window !== 'undefined' ? window : globalThis);
