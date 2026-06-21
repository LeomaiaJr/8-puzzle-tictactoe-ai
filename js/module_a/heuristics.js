/*
 * heuristics.js — admissible heuristics for the N-puzzle.
 *
 * State is a flat array of length size*size. The blank is 0. The goal places
 * value v at index v-1 (so the goal is [1,2,...,n-1,0]); therefore the goal
 * index of tile v is simply v-1.
 *
 * Both heuristics are admissible (never overestimate the true cost):
 *   - Manhattan: each move slides one tile one cell, reducing the summed
 *     Manhattan distance by at most 1, so the true cost >= the sum.
 *   - Misplaced tiles: each misplaced tile needs at least one move.
 */
(function (root) {
  'use strict';
  var App = root.App || (root.App = {});

  function sizeOf(state) {
    return Math.round(Math.sqrt(state.length));
  }

  var Heuristics = {
    manhattan: function (state) {
      var size = sizeOf(state);
      var d = 0;
      for (var i = 0; i < state.length; i++) {
        var v = state[i];
        if (v === 0) continue;
        var gi = v - 1;
        var dr = Math.abs(Math.floor(i / size) - Math.floor(gi / size));
        var dc = Math.abs((i % size) - (gi % size));
        d += dr + dc;
      }
      return d;
    },

    misplaced: function (state) {
      var n = state.length;
      var count = 0;
      for (var i = 0; i < n; i++) {
        var v = state[i];
        if (v === 0) continue;
        if (v !== i + 1) count++;
      }
      return count;
    },

    // Lookup table by key used by the UI / solvers.
    byName: function (name) {
      return name === 'misplaced' ? Heuristics.misplaced : Heuristics.manhattan;
    },
    label: function (name) {
      return name === 'misplaced' ? 'Misplaced Tiles' : 'Manhattan Distance';
    }
  };

  App.Heuristics = Heuristics;
})(typeof window !== 'undefined' ? window : globalThis);
