/*
 * test-framework.js — a tiny zero-dependency test harness shared by the browser
 * runner (tests/test-runner.html) and the Node runner (tools/run-tests.cjs).
 * Exposes describe/it and a few assertions as globals.
 */
(function (root) {
  'use strict';
  var App = root.App || (root.App = {});

  var suites = [];
  var current = null;

  var Test = {
    suites: suites,

    describe: function (name, fn) {
      current = { name: name, tests: [] };
      suites.push(current);
      fn();
      current = null;
    },

    it: function (name, fn) {
      (current || (current = { name: 'default', tests: [] }, suites.push(current), current))
        .tests.push({ name: name, fn: fn });
    },

    run: function () {
      var passed = 0, failed = 0, results = [];
      suites.forEach(function (suite) {
        var sres = { name: suite.name, tests: [] };
        suite.tests.forEach(function (t) {
          try {
            t.fn();
            passed++;
            sres.tests.push({ name: t.name, ok: true });
          } catch (e) {
            failed++;
            sres.tests.push({ name: t.name, ok: false, error: e.message });
          }
        });
        results.push(sres);
      });
      return { passed: passed, failed: failed, total: passed + failed, results: results };
    }
  };

  /* ----------------------------------------------------------- assertions */
  function assert(cond, msg) {
    if (!cond) throw new Error(msg || 'Expected truthy value');
  }
  function eq(actual, expected, msg) {
    if (actual !== expected) {
      throw new Error((msg ? msg + ' — ' : '') + 'expected ' + expected + ' but got ' + actual);
    }
  }
  function arrEq(actual, expected, msg) {
    var ok = actual && expected && actual.length === expected.length;
    for (var i = 0; ok && i < actual.length; i++) if (actual[i] !== expected[i]) ok = false;
    if (!ok) {
      throw new Error((msg ? msg + ' — ' : '') + 'expected [' + expected + '] but got [' + actual + ']');
    }
  }

  App.Test = Test;
  root.describe = Test.describe.bind(Test);
  root.it = Test.it.bind(Test);
  root.assert = assert;
  root.eq = eq;
  root.arrEq = arrEq;
})(typeof window !== 'undefined' ? window : globalThis);
