/*
 * metrics.js — canonical performance-metric shape + a small run history that
 * the shared dashboard renders so algorithms can be compared side by side.
 *
 * A metric entry:
 *   {
 *     module:        'A' | 'B',
 *     algorithm:     string,
 *     heuristic:     string | null,   // Module A informed search only
 *     decisionTimeMs:number,
 *     nodesExplored: number,
 *     solutionLength:number | null,   // Module A
 *     pruning:       number | null,   // Module B, percent pruned vs Minimax
 *     status:        string           // free-form (turn / result / note)
 *   }
 */
(function (root) {
  'use strict';
  var App = root.App || (root.App = {});

  var MAX_HISTORY = 12;

  var Metrics = {
    history: [],
    listeners: [],

    onChange: function (fn) { this.listeners.push(fn); },
    _emit: function () { this.listeners.forEach(function (fn) { fn(); }); },

    // Record a completed run and notify listeners (e.g. the dashboard).
    record: function (entry) {
      this.history.unshift(entry);
      if (this.history.length > MAX_HISTORY) this.history.pop();
      this._emit();
      return entry;
    },

    clear: function () {
      this.history = [];
      this._emit();
    }
  };

  App.Metrics = Metrics;
})(typeof window !== 'undefined' ? window : globalThis);
