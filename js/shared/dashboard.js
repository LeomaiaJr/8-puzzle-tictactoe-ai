/*
 * dashboard.js — the single, shared Performance Dashboard component used by
 * BOTH modules (extra credit: "a truly shared dashboard component").
 *
 * Each view contains a `.dashboard-mount` element; the active view calls
 * Dashboard.attach(mountEl). One instance, one render path, two modules.
 */
(function (root) {
  'use strict';
  var App = root.App || (root.App = {});
  var util = App.util;

  var Dashboard = {
    mount: null,
    live: null,        // currently-running / latest metric snapshot

    attach: function (mountEl) {
      this.mount = mountEl;
      this.render();
    },

    // Show a live (possibly in-progress) snapshot above the history table.
    setLive: function (snapshot) {
      this.live = snapshot;
      this.render();
    },

    clear: function () {
      this.live = null;
      this.render();
    },

    _metricCard: function (label, value, accent) {
      return (
        '<div class="metric-card' + (accent ? ' metric-card--accent' : '') + '">' +
        '<div class="metric-value">' + value + '</div>' +
        '<div class="metric-label">' + label + '</div>' +
        '</div>'
      );
    },

    render: function () {
      if (!this.mount) return;
      var m = this.live;
      var cards = '';

      if (m) {
        cards += this._metricCard('Algorithm', m.algorithm || '—', true);
        cards += this._metricCard('Decision Time',
          m.decisionTimeMs != null ? util.formatMs(m.decisionTimeMs) : '—');
        cards += this._metricCard('Nodes Explored',
          m.nodesExplored != null ? util.formatInt(m.nodesExplored) : '—');
        if (m.module === 'A') {
          cards += this._metricCard('Solution Length',
            m.solutionLength != null ? m.solutionLength + ' moves' : '—');
          if (m.heuristic) cards += this._metricCard('Heuristic', m.heuristic);
        } else {
          cards += this._metricCard('Pruning Efficiency',
            m.pruning != null ? m.pruning.toFixed(1) + '%' : '—');
        }
      } else {
        cards = '<div class="dashboard-empty">Run an algorithm to see live metrics.</div>';
      }

      var status = m && m.status
        ? '<div class="dashboard-status">' + m.status + '</div>' : '';

      this.mount.innerHTML =
        '<div class="dashboard">' +
        '<div class="dashboard-head"><h3>Performance Dashboard</h3>' + status + '</div>' +
        '<div class="metric-grid">' + cards + '</div>' +
        this._historyTable() +
        '</div>';
    },

    _historyTable: function () {
      var rows = App.Metrics.history;
      if (!rows.length) return '';
      var html =
        '<div class="history">' +
        '<div class="history-title">Run history <span>(compare side by side)</span></div>' +
        '<table class="history-table"><thead><tr>' +
        '<th>Module</th><th>Algorithm</th><th>Time</th><th>Nodes</th><th>Len / Prune</th>' +
        '</tr></thead><tbody>';
      rows.forEach(function (r) {
        var last = r.module === 'A'
          ? (r.solutionLength != null ? r.solutionLength + ' mv' : '—')
          : (r.pruning != null ? r.pruning.toFixed(1) + '%' : '—');
        var t = r.decisionTimeMs != null ? util.formatMs(r.decisionTimeMs) : '—';
        var n = r.nodesExplored != null ? util.formatInt(r.nodesExplored) : '—';
        html +=
          '<tr><td>' + r.module + '</td><td>' + r.algorithm + '</td>' +
          '<td>' + t + '</td>' +
          '<td>' + n + '</td>' +
          '<td>' + last + '</td></tr>';
      });
      html += '</tbody></table></div>';
      return html;
    }
  };

  // Re-render history whenever a new run is recorded.
  if (App.Metrics) App.Metrics.onChange(function () { Dashboard.render(); });

  App.Dashboard = Dashboard;
})(typeof window !== 'undefined' ? window : globalThis);
