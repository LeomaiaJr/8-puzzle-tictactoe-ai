/*
 * theme.js — dark/light theme toggle (extra credit), persisted in localStorage.
 */
(function (root) {
  'use strict';
  var App = root.App || (root.App = {});

  var STORAGE_KEY = 'aisl.theme';
  var current = 'dark';

  function apply(theme) {
    current = theme;
    document.documentElement.setAttribute('data-theme', theme);
    var btn = document.getElementById('theme-toggle');
    if (btn) btn.textContent = theme === 'dark' ? '☀️' : '\u{1F319}';
    try { localStorage.setItem(STORAGE_KEY, theme); } catch (e) {}
  }

  var Theme = {
    init: function () {
      var saved = 'dark';
      try { saved = localStorage.getItem(STORAGE_KEY) || 'dark'; } catch (e) {}
      apply(saved);
      var btn = document.getElementById('theme-toggle');
      if (btn) {
        btn.addEventListener('click', function () {
          apply(current === 'dark' ? 'light' : 'dark');
        });
      }
    },
    get: function () { return current; }
  };

  App.Theme = Theme;
})(typeof window !== 'undefined' ? window : globalThis);
