/*
 * tictactoe-ui.js — Module B view controller.
 *
 * Modes:  Human vs AI, AI vs AI (auto-play with step visualization), and
 * Human vs Human (extra credit). Algorithms (Minimax / Alpha-Beta) are
 * selectable per AI. Board is 3x3 (perfect play) or 4x4 k-in-a-row
 * (depth-limited heuristic search — the generalization extra credit).
 * Every AI decision is pushed to the shared performance dashboard.
 */
(function (root) {
  'use strict';
  var App = root.App || (root.App = {});
  var T = App.TicTacToe;
  var Minimax = App.Minimax;

  var g = {
    size: 3, k: 3,
    board: null,
    current: T.X,
    mode: 'hvai',          // 'hvai' | 'aivai' | 'hvh'
    humanPlayer: T.X,      // HvAI: which side the human controls
    over: false,
    auto: { playing: false, timer: null },
    els: {}
  };

  function $(id) { return document.getElementById(id); }

  function cacheEls() {
    g.els = {
      board: $('ttt-board'),
      mode: $('ttt-mode'),
      size: $('ttt-size'),
      algoX: $('ttt-algo'),
      algoO: $('ttt-algo-o'),
      algoOWrap: $('ttt-algo-o-wrap'),
      first: $('ttt-first'),
      firstWrap: $('ttt-first-wrap'),
      start: $('ttt-start'),
      play: $('ttt-play'),
      pause: $('ttt-pause'),
      step: $('ttt-step'),
      speed: $('ttt-speed'),
      autoWrap: $('ttt-auto-wrap'),
      status: $('ttt-status')
    };
  }

  function depthLimit() { return g.size === 3 ? 9 : 4; }
  function algoFor(player) {
    return player === T.X ? g.els.algoX.value : g.els.algoO.value;
  }

  /* -------------------------------------------------------- board render */
  function buildBoard() {
    var board = g.els.board;
    board.innerHTML = '';
    board.style.setProperty('--grid', g.size);
    for (var i = 0; i < g.board.length; i++) {
      var cell = document.createElement('button');
      cell.className = 'cell';
      cell.setAttribute('type', 'button');
      cell.dataset.index = i;
      (function (idx) {
        cell.addEventListener('click', function () { onCellClick(idx); });
      })(i);
      board.appendChild(cell);
    }
    renderBoard();
  }

  function renderBoard(winLine) {
    var cells = g.els.board.children;
    for (var i = 0; i < g.board.length; i++) {
      var cell = cells[i];
      var v = g.board[i];
      cell.textContent = T.symbol(v);
      cell.className = 'cell' +
        (v === T.X ? ' cell--x' : v === T.O ? ' cell--o' : '') +
        (v === 0 && !g.over ? ' cell--open' : '');
    }
    if (winLine) {
      for (var w = 0; w < winLine.length; w++) cells[winLine[w]].classList.add('cell--win');
    }
  }

  /* -------------------------------------------------------- game control */
  function newGame() {
    stopAuto();
    g.size = parseInt(g.els.size.value, 10);
    g.k = T.defaultK(g.size);
    g.board = T.empty(g.size);
    g.current = T.X;
    g.over = false;
    g.mode = g.els.mode.value;
    g.humanPlayer = (g.els.first.value === 'human') ? T.X : T.O;
    buildBoard();
    if (g.els.play) g.els.play.disabled = false;
    if (g.els.step) g.els.step.disabled = false;
    updateStatus();
    // If the first mover is an AI, get it going.
    if (g.mode === 'aivai') {
      setStatus('AI vs AI ready — press Play (or Step).');
    } else if (g.mode === 'hvai' && g.current !== g.humanPlayer) {
      setTimeout(aiTakeTurn, 250);
    }
  }

  function onCellClick(idx) {
    if (g.over || g.board[idx] !== 0) return;
    if (g.mode === 'aivai') return;                 // board not clickable
    if (g.mode === 'hvai' && g.current !== g.humanPlayer) return;

    place(idx, g.current);
    if (App.Sound) App.Sound.click();
    if (finishIfOver()) return;
    g.current = T.other(g.current);
    updateStatus();
    if (g.mode === 'hvai') setTimeout(aiTakeTurn, 220);
  }

  function place(idx, player) {
    g.board[idx] = player;
    renderBoard();
  }

  // One AI decision for the current player (used by HvAI and AIvAI).
  function aiTakeTurn() {
    if (g.over) return;
    var player = g.current;
    var algo = algoFor(player);
    var move, nodes, pruning = null, timeMs;

    if (algo === 'alphabeta') {
      var rep = Minimax.pruningReport(g.board, player, g.size, g.k, depthLimit());
      move = rep.move; nodes = rep.alphabetaNodes; pruning = rep.pruning; timeMs = rep.timeMs;
    } else {
      var mm = Minimax.minimax(g.board, player, g.size, g.k, depthLimit());
      move = mm.move; nodes = mm.nodes; timeMs = mm.timeMs;
    }

    if (move < 0) return; // no legal move (terminal board) — nothing to play
    pushMetrics(player, algo, nodes, pruning, timeMs);

    place(move, player);
    if (App.Sound) App.Sound.move();
    if (finishIfOver()) return;
    g.current = T.other(g.current);
    updateStatus();
  }

  function pushMetrics(player, algo, nodes, pruning, timeMs) {
    var label = (algo === 'alphabeta' ? 'Alpha-Beta' : 'Minimax');
    var snapshot = {
      module: 'B',
      algorithm: label + ' (' + T.symbol(player) + ')',
      heuristic: null,
      decisionTimeMs: timeMs,
      nodesExplored: nodes,
      solutionLength: null,
      pruning: pruning,
      status: T.symbol(player) + ' played ' + label +
        (pruning != null ? ' — pruned ' + pruning.toFixed(1) + '%' : '')
    };
    App.Dashboard.setLive(snapshot);
    App.Metrics.record(snapshot);
  }

  function finishIfOver() {
    var w = T.winner(g.board, g.size, g.k);
    if (w === null) return false;
    g.over = true;
    stopAuto();
    var line = T.winningLine(g.board, g.size, g.k);
    renderBoard(line);
    if (w === 0) { setStatus('Draw.'); if (App.Sound) App.Sound.draw(); }
    else { setStatus(T.symbol(w) + ' wins!'); if (App.Sound) App.Sound.win(); }
    // Game over: the auto-play transport controls do nothing until New game.
    if (g.mode === 'aivai') { g.els.play.disabled = true; g.els.step.disabled = true; }
    return true;
  }

  /* -------------------------------------------------------- AI vs AI loop */
  function playAuto() {
    if (g.mode !== 'aivai' || g.over) return;
    g.auto.playing = true;
    g.els.play.disabled = true;
    g.els.pause.disabled = false;
    scheduleAuto();
  }

  function scheduleAuto() {
    var delay = 1100 - parseInt(g.els.speed.value, 10); // slider 100..1000
    g.auto.timer = setTimeout(function () {
      if (g.over) { stopAuto(); return; }
      aiTakeTurn();
      if (g.over || !g.auto.playing) { stopAuto(); return; }
      scheduleAuto();
    }, Math.max(120, delay));
  }

  function stopAuto() {
    if (g.auto.timer) clearTimeout(g.auto.timer);
    g.auto.timer = null;
    g.auto.playing = false;
    if (g.els.play) g.els.play.disabled = false;
    if (g.els.pause) g.els.pause.disabled = true;
  }

  /* --------------------------------------------------------------- status */
  function updateStatus() {
    if (g.over) return;
    var who;
    if (g.mode === 'hvh') who = T.symbol(g.current) + "'s turn (human)";
    else if (g.mode === 'aivai') who = T.symbol(g.current) + "'s turn (AI)";
    else who = (g.current === g.humanPlayer)
      ? 'Your turn (' + T.symbol(g.humanPlayer) + ')'
      : 'AI is thinking… (' + T.symbol(g.current) + ')';
    setStatus(who);
  }
  function setStatus(msg) {
    g.els.status.textContent = msg;
    g.els.status.className = 'status' + (g.over ? ' status--good' : '');
  }

  /* ----------------------------------------------------- control wiring */
  function syncControls() {
    var mode = g.els.mode.value;
    g.els.autoWrap.style.display = mode === 'aivai' ? '' : 'none';
    g.els.algoOWrap.style.display = mode === 'aivai' ? '' : 'none';
    g.els.firstWrap.style.display = mode === 'hvai' ? '' : 'none';
    var algoLabel = $('ttt-algo-label');
    if (algoLabel) algoLabel.textContent = mode === 'aivai' ? 'Algorithm (X)' : 'AI algorithm';
  }

  function bind() {
    var e = g.els;
    e.mode.addEventListener('change', function () { syncControls(); newGame(); });
    e.size.addEventListener('change', newGame);
    e.first.addEventListener('change', newGame);
    e.start.addEventListener('click', newGame);
    e.play.addEventListener('click', playAuto);
    e.pause.addEventListener('click', stopAuto);
    e.step.addEventListener('click', function () { stopAuto(); if (!g.over) aiTakeTurn(); });
  }

  var TicTacToeUI = {
    init: function () {
      cacheEls();
      bind();
      syncControls();
      newGame();
    },
    onEnter: function () { App.Dashboard.attach($('dashboard-b')); App.Dashboard.clear(); },
    onLeave: function () { stopAuto(); }
  };

  App.TicTacToeUI = TicTacToeUI;
})(typeof window !== 'undefined' ? window : globalThis);
