/*
 * router.js — minimal hash router that switches between the landing page and
 * the two modules from a single entry point. Views are <section> elements with
 * a `data-view` attribute; the matching nav link gets an active class.
 */
(function (root) {
  'use strict';
  var App = root.App || (root.App = {});

  var routes = {};   // name -> { onEnter, onLeave }
  var currentName = null;

  var Router = {
    register: function (name, hooks) {
      routes[name] = hooks || {};
    },

    go: function (name) {
      if (!routes[name]) name = 'home';
      if (currentName && routes[currentName] && routes[currentName].onLeave) {
        routes[currentName].onLeave();
      }
      currentName = name;

      var views = document.querySelectorAll('[data-view]');
      for (var i = 0; i < views.length; i++) {
        views[i].classList.toggle('view--active', views[i].getAttribute('data-view') === name);
      }
      var links = document.querySelectorAll('[data-route]');
      for (var j = 0; j < links.length; j++) {
        links[j].classList.toggle('nav-link--active', links[j].getAttribute('data-route') === name);
      }
      if (routes[name].onEnter) routes[name].onEnter();
      if (('#/' + name) !== location.hash && !(name === 'home' && location.hash === '')) {
        history.replaceState(null, '', '#/' + name);
      }
      window.scrollTo(0, 0);
    },

    init: function () {
      var self = this;
      window.addEventListener('hashchange', function () {
        self.go((location.hash || '#/home').replace('#/', ''));
      });
      document.addEventListener('click', function (e) {
        var el = e.target.closest('[data-route]');
        if (el) {
          e.preventDefault();
          self.go(el.getAttribute('data-route'));
        }
      });
      self.go((location.hash || '#/home').replace('#/', ''));
    }
  };

  App.Router = Router;
})(typeof window !== 'undefined' ? window : globalThis);
