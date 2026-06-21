/*
 * app.js — application bootstrap. Initializes shared systems, both module
 * controllers, registers the router views, and starts on the landing page.
 */
(function (root) {
  'use strict';
  var App = root.App;

  function boot() {
    App.Theme.init();
    App.Sound.init();

    App.PuzzleUI.init();
    App.TicTacToeUI.init();

    App.Router.register('home', {});
    App.Router.register('puzzle', {
      onEnter: App.PuzzleUI.onEnter, onLeave: App.PuzzleUI.onLeave
    });
    App.Router.register('tictactoe', {
      onEnter: App.TicTacToeUI.onEnter, onLeave: App.TicTacToeUI.onLeave
    });

    App.Router.init();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(typeof window !== 'undefined' ? window : globalThis);
