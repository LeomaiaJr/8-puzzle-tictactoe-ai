/*
 * storage.js — thin wrapper over localStorage for save/load (extra credit).
 * All values are JSON-encoded. Fails silently when storage is unavailable.
 */
(function (root) {
  'use strict';
  var App = root.App || (root.App = {});

  var Storage = {
    save: function (key, value) {
      try {
        localStorage.setItem('aisl.' + key, JSON.stringify(value));
        return true;
      } catch (e) {
        return false;
      }
    },
    load: function (key) {
      try {
        var raw = localStorage.getItem('aisl.' + key);
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        return null;
      }
    },
    remove: function (key) {
      try { localStorage.removeItem('aisl.' + key); } catch (e) {}
    },
    has: function (key) {
      try { return localStorage.getItem('aisl.' + key) !== null; } catch (e) { return false; }
    }
  };

  App.Storage = Storage;
})(typeof window !== 'undefined' ? window : globalThis);
