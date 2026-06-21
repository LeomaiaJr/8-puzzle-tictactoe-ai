/*
 * namespace.js — root namespace, shared utilities, and a binary MinHeap.
 *
 * Every other file attaches to the single global `App` object. We resolve the
 * global in a way that works in both the browser (window) and Node (globalThis),
 * so the pure-logic files can be reused by the Node benchmark/test harness.
 */
(function (root) {
  'use strict';

  var App = root.App || (root.App = {});
  App.version = '1.0.0';

  /* ----------------------------------------------------------------- utils */
  var util = App.util || (App.util = {});

  // Shallow copy of a flat array (puzzle/board states are flat arrays).
  util.cloneArray = function (arr) {
    return arr.slice();
  };

  util.arraysEqual = function (a, b) {
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  };

  // Stable string key for a state, used as a visited-set key.
  util.keyOf = function (arr) {
    return arr.join(',');
  };

  // Fisher–Yates shuffle (in place), returns the array.
  util.shuffle = function (arr, rng) {
    rng = rng || Math.random;
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  };

  util.formatMs = function (ms) {
    if (ms < 1) return ms.toFixed(3) + ' ms';
    if (ms < 1000) return ms.toFixed(1) + ' ms';
    return (ms / 1000).toFixed(2) + ' s';
  };

  util.formatInt = function (n) {
    return n.toLocaleString('en-US');
  };

  // High-resolution clock that works in the browser and Node.
  util.now = function () {
    if (typeof performance !== 'undefined' && performance.now) {
      return performance.now();
    }
    return Date.now();
  };

  /* -------------------------------------------------------------- MinHeap */
  // Generic binary min-heap. compare(a, b) < 0 means `a` has higher priority.
  function MinHeap(compare) {
    this._data = [];
    this._compare = compare;
  }

  MinHeap.prototype.size = function () {
    return this._data.length;
  };

  MinHeap.prototype.isEmpty = function () {
    return this._data.length === 0;
  };

  MinHeap.prototype.peek = function () {
    return this._data[0];
  };

  MinHeap.prototype.push = function (item) {
    var data = this._data;
    data.push(item);
    var i = data.length - 1;
    while (i > 0) {
      var parent = (i - 1) >> 1;
      if (this._compare(data[i], data[parent]) < 0) {
        var tmp = data[i];
        data[i] = data[parent];
        data[parent] = tmp;
        i = parent;
      } else {
        break;
      }
    }
  };

  MinHeap.prototype.pop = function () {
    var data = this._data;
    var top = data[0];
    var last = data.pop();
    if (data.length > 0) {
      data[0] = last;
      this._siftDown(0);
    }
    return top;
  };

  MinHeap.prototype._siftDown = function (i) {
    var data = this._data;
    var n = data.length;
    while (true) {
      var left = 2 * i + 1;
      var right = 2 * i + 2;
      var smallest = i;
      if (left < n && this._compare(data[left], data[smallest]) < 0) smallest = left;
      if (right < n && this._compare(data[right], data[smallest]) < 0) smallest = right;
      if (smallest === i) break;
      var tmp = data[i];
      data[i] = data[smallest];
      data[smallest] = tmp;
      i = smallest;
    }
  };

  App.MinHeap = MinHeap;
})(typeof window !== 'undefined' ? window : globalThis);
