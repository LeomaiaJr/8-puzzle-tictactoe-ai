/*
 * sound.js — lightweight sound effects (extra credit), synthesized with the
 * Web Audio API so the repository carries no binary audio assets and works
 * fully offline. Can be muted; preference persisted in localStorage.
 */
(function (root) {
  'use strict';
  var App = root.App || (root.App = {});

  var STORAGE_KEY = 'aisl.sound';
  var ctx = null;
  var enabled = true;

  function ensureCtx() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  }

  // Play a short tone. type: 'move' | 'click' | 'win' | 'draw' | 'error'.
  function tone(freq, durationMs, kind) {
    if (!enabled) return;
    var c = ensureCtx();
    if (!c) return;
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = kind === 'win' ? 'triangle' : 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.18, c.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + durationMs / 1000);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + durationMs / 1000);
  }

  var Sound = {
    init: function () {
      try { enabled = localStorage.getItem(STORAGE_KEY) !== 'off'; } catch (e) {}
      var btn = document.getElementById('sound-toggle');
      if (btn) {
        this._render(btn);
        btn.addEventListener('click', function () {
          Sound.toggle();
          Sound._render(btn);
        });
      }
    },
    _render: function (btn) {
      btn.textContent = enabled ? '\u{1F50A}' : '\u{1F507}';
    },
    toggle: function () {
      enabled = !enabled;
      try { localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off'); } catch (e) {}
    },
    move: function () { tone(440, 70, 'move'); },
    click: function () { tone(540, 60, 'click'); },
    win: function () { tone(660, 140, 'win'); setTimeout(function () { tone(880, 200, 'win'); }, 130); },
    draw: function () { tone(330, 180, 'draw'); },
    error: function () { tone(160, 200, 'error'); }
  };

  App.Sound = Sound;
})(typeof window !== 'undefined' ? window : globalThis);
