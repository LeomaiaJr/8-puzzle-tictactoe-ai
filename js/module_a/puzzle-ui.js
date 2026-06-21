/*
 * puzzle-ui.js — Module A view controller. Wires the 8-puzzle (and 4x4
 * generalization) to the DOM: numbered or image tiles, manual play with a
 * sliding animation, shuffle, the standardized test puzzle, step-by-step
 * solve playback with pause/speed, undo, and save/load.
 */
(function (root) {
  'use strict';
  var App = root.App || (root.App = {});
  var M = App.PuzzleModel;
  var H = App.Heuristics;
  var Solvers = App.Solvers;

  var TEST_PUZZLE = [[8, 1, 3], [4, 0, 2], [7, 6, 5]]; // standardized instance

  var ui = {
    size: 3,
    source: 'numbered',     // 'numbered' | 'image'
    pieces: null,           // image data-URLs by goal position, or null
    state: null,
    tiles: {},              // value -> tile element
    history: [],            // states for undo (manual play)
    solution: null,         // last solver result
    playback: { idx: 0, timer: null, playing: false },
    els: {}
  };

  function $(id) { return document.getElementById(id); }

  function cacheEls() {
    ui.els = {
      board: $('puzzle-board'),
      size: $('puzzle-size'),
      source: $('puzzle-source'),
      uploadBtn: $('puzzle-upload-btn'),
      file: $('puzzle-image-input'),
      algo: $('puzzle-algo'),
      heuristic: $('puzzle-heuristic'),
      heuristicWrap: $('puzzle-heuristic-wrap'),
      shuffle: $('puzzle-shuffle'),
      testcase: $('puzzle-testcase'),
      reset: $('puzzle-reset'),
      solve: $('puzzle-solve'),
      undo: $('puzzle-undo'),
      save: $('puzzle-save'),
      load: $('puzzle-load'),
      play: $('puzzle-play'),
      pause: $('puzzle-pause'),
      step: $('puzzle-step'),
      replay: $('puzzle-replay'),
      speed: $('puzzle-speed'),
      status: $('puzzle-status'),
      stepInfo: $('puzzle-step-info')
    };
  }

  /* --------------------------------------------------------- board setup */
  function buildTiles() {
    var board = ui.els.board;
    board.innerHTML = '';
    board.style.setProperty('--grid', ui.size);
    ui.tiles = {};
    for (var v = 1; v < ui.size * ui.size; v++) {
      var t = document.createElement('button');
      t.className = 'tile';
      t.setAttribute('type', 'button');
      t.dataset.value = v;
      if (ui.source === 'image' && ui.pieces) {
        t.style.backgroundImage = 'url(' + ui.pieces[v - 1] + ')';
        t.classList.add('tile--image');
      } else {
        t.textContent = v;
      }
      (function (val) {
        t.addEventListener('click', function () { onTileClick(val); });
      })(v);
      ui.tiles[v] = t;
      board.appendChild(t);
    }
    positionTiles(false);
  }

  function positionTiles(animate) {
    var board = ui.els.board;
    var cell = board.clientWidth / ui.size;
    if (!cell) return; // board not visible yet; onEnter re-runs this once shown
    for (var i = 0; i < ui.state.length; i++) {
      var v = ui.state[i];
      if (v === 0) continue;
      var t = ui.tiles[v];
      if (!t) continue;
      t.style.transition = animate ? '' : 'none';
      t.style.width = cell + 'px';
      t.style.height = cell + 'px';
      t.style.transform = 'translate(' + (i % ui.size) * cell + 'px,' +
        Math.floor(i / ui.size) * cell + 'px)';
      if (!animate) {
        // Force reflow so future moves animate from the correct spot.
        void t.offsetWidth;
        t.style.transition = '';
      }
    }
    highlightMovable();
  }

  function highlightMovable() {
    var bi = M.blankIndex(ui.state);
    var size = ui.size;
    var br = Math.floor(bi / size), bc = bi % size;
    for (var v in ui.tiles) {
      var idx = ui.state.indexOf(parseInt(v, 10));
      var r = Math.floor(idx / size), c = idx % size;
      var movable = (Math.abs(r - br) + Math.abs(c - bc)) === 1;
      ui.tiles[v].classList.toggle('tile--movable', movable);
    }
  }

  /* -------------------------------------------------------- interactions */
  function onTileClick(value) {
    if (ui.playback.playing) return;
    var next = M.slideTile(ui.state, value);
    if (!next) return;
    ui.history.push(ui.state.slice());
    ui.state = next;
    if (App.Sound) App.Sound.move();
    positionTiles(true);
    updateStatus();
    checkSolved();
  }

  function setState(state, rebuild) {
    ui.state = state.slice();
    ui.history = [];
    ui.solution = null;
    stopPlayback();
    if (rebuild) buildTiles();
    else positionTiles(false);
    updateStatus();
    clearStepInfo();
  }

  function updateStatus() {
    var solved = M.isGoal(ui.state);
    var moves = ui.history.length; // manual moves since the last reset/shuffle
    var suffix = moves ? ' · ' + moves + (moves === 1 ? ' move' : ' moves') : '';
    ui.els.status.textContent = solved
      ? (moves ? 'Solved in ' + moves + ' moves! 🎉' : 'Solved! 🎉')
      : (M.isSolvable(ui.state) ? 'Solvable' + suffix : 'Unsolvable configuration');
    ui.els.status.className = 'status ' +
      (solved ? 'status--good' : (M.isSolvable(ui.state) ? '' : 'status--bad'));
  }

  function checkSolved() {
    if (M.isGoal(ui.state)) {
      if (App.Sound) App.Sound.win();
      for (var v in ui.tiles) ui.tiles[v].classList.add('tile--solved');
    } else {
      for (var w in ui.tiles) ui.tiles[w].classList.remove('tile--solved');
    }
  }

  /* --------------------------------------------------------------- solve */
  function solve() {
    if (M.isGoal(ui.state)) { flashStatus('Already solved.'); return; }
    if (!M.isSolvable(ui.state)) { flashStatus('This configuration is unsolvable.'); return; }

    var algo = ui.els.algo.value;
    var meta = Solvers.meta(algo);
    var hName = ui.els.heuristic.value;
    var opts = { heuristic: H.byName(hName) };

    ui.els.solve.disabled = true;
    ui.els.status.textContent = 'Solving with ' + meta.label + '…';

    // Defer so the "Solving…" label paints before a synchronous search.
    setTimeout(function () {
      var result = Solvers.run(algo, ui.state, opts);
      ui.els.solve.disabled = false;

      if (!result.found) {
        flashStatus(result.aborted
          ? 'Search aborted after ' + result.nodesExpanded.toLocaleString() +
            ' nodes (try A* or IDA* on 4x4).'
          : 'No solution found.');
        recordMetrics(result, meta, hName);
        return;
      }
      ui.solution = result;
      recordMetrics(result, meta, hName);
      startPlayback();
    }, 30);
  }

  function recordMetrics(result, meta, hName) {
    var snapshot = {
      module: 'A',
      algorithm: meta.label,
      heuristic: meta.informed ? H.label(hName) : null,
      decisionTimeMs: result.timeMs,
      nodesExplored: result.nodesExpanded,
      solutionLength: result.found ? result.solutionLength : null,
      pruning: null,
      status: result.found
        ? (result.optimal ? 'Optimal solution found.' : 'Solution found (not guaranteed optimal).')
        : 'Search did not return a solution.'
    };
    App.Dashboard.setLive(snapshot);
    if (result.found) App.Metrics.record(snapshot);
  }

  /* ----------------------------------------------------- step-by-step UI */
  function startPlayback() {
    if (!ui.solution) return;
    // Reset board to the solution's start, then play forward.
    ui.playback.idx = 0;
    ui.state = ui.solution.path[0].slice();
    positionTiles(false);
    updateStepInfo();
    play();
  }

  function play() {
    if (!ui.solution) return;
    stopPlayback();
    ui.playback.playing = true;
    ui.els.play.disabled = true;
    ui.els.pause.disabled = false;
    scheduleStep();
  }

  function scheduleStep() {
    var delay = 650 - parseInt(ui.els.speed.value, 10); // slider 50..600
    ui.playback.timer = setTimeout(function () {
      if (!stepForward()) { stopPlayback(); return; }
      scheduleStep();
    }, Math.max(60, delay));
  }

  function stepForward() {
    if (!ui.solution) return false;
    if (ui.playback.idx >= ui.solution.path.length - 1) {
      checkSolved();
      return false;
    }
    ui.playback.idx++;
    ui.state = ui.solution.path[ui.playback.idx].slice();
    if (App.Sound) App.Sound.move();
    positionTiles(true);
    updateStepInfo();
    if (ui.playback.idx === ui.solution.path.length - 1) checkSolved();
    return true;
  }

  function stopPlayback() {
    if (ui.playback.timer) clearTimeout(ui.playback.timer);
    ui.playback.timer = null;
    ui.playback.playing = false;
    if (ui.els.play) ui.els.play.disabled = false;
    if (ui.els.pause) ui.els.pause.disabled = true;
  }

  function updateStepInfo() {
    if (!ui.solution) { clearStepInfo(); return; }
    ui.els.stepInfo.textContent = 'Move ' + ui.playback.idx + ' / ' +
      (ui.solution.path.length - 1);
  }
  function clearStepInfo() { if (ui.els.stepInfo) ui.els.stepInfo.textContent = ''; }

  function flashStatus(msg) {
    ui.els.status.textContent = msg;
    if (App.Sound) App.Sound.error();
  }

  /* ------------------------------------------------------------- sources */
  function applySize() {
    ui.size = parseInt(ui.els.size.value, 10);
    ui.pieces = null;
    if (ui.source === 'image') { ui.source = 'numbered'; ui.els.source.value = 'numbered'; }
    setState(M.goal(ui.size), true);
  }

  function handleUpload(file) {
    App.ImageSlicer.fromFile(file, ui.size).then(function (pieces) {
      ui.pieces = pieces;
      ui.source = 'image';
      ui.els.source.value = 'image';
      setState(M.shuffle(ui.size), true);
      flashOk('Image loaded — shuffled and ready.');
    }).catch(function (err) {
      flashStatus(err.message || 'Could not load image.');
    });
  }

  function flashOk(msg) {
    ui.els.status.textContent = msg;
    ui.els.status.className = 'status status--good';
  }

  function syncHeuristicVisibility() {
    var meta = Solvers.meta(ui.els.algo.value);
    ui.els.heuristicWrap.style.display = meta && meta.informed ? '' : 'none';
  }

  /* ---------------------------------------------------------------- save */
  function save() {
    App.Storage.save('puzzle', {
      size: ui.size, source: ui.source, pieces: ui.pieces, state: ui.state
    });
    flashOk('Puzzle saved.');
  }

  function load() {
    var data = App.Storage.load('puzzle');
    if (!data) { flashStatus('No saved puzzle found.'); return; }
    ui.size = data.size; ui.source = data.source; ui.pieces = data.pieces || null;
    ui.els.size.value = String(ui.size);
    ui.els.source.value = ui.source;
    setState(data.state, true);
    flashOk('Puzzle loaded.');
  }

  function undo() {
    if (ui.playback.playing) return;
    if (!ui.history.length) return;
    ui.state = ui.history.pop();
    positionTiles(true);
    updateStatus();
    checkSolved();
  }

  /* ------------------------------------------------------------- wire up */
  function bind() {
    var e = ui.els;
    e.size.addEventListener('change', applySize);
    e.source.addEventListener('change', function () {
      if (e.source.value === 'image') {
        // No image yet: open the picker but keep the dropdown in sync with the
        // board if the user cancels (handleUpload sets source on success).
        if (!ui.pieces) { e.file.click(); e.source.value = ui.source; }
        else { ui.source = 'image'; buildTiles(); }
      } else {
        ui.source = 'numbered';
        buildTiles();
      }
    });
    e.uploadBtn.addEventListener('click', function () { e.file.click(); });
    e.file.addEventListener('change', function () {
      if (e.file.files && e.file.files[0]) handleUpload(e.file.files[0]);
      e.file.value = '';
    });
    e.algo.addEventListener('change', syncHeuristicVisibility);
    e.shuffle.addEventListener('click', function () { setState(M.shuffle(ui.size), false); });
    e.testcase.addEventListener('click', function () {
      ui.size = 3; e.size.value = '3'; ui.source = 'numbered'; e.source.value = 'numbered';
      ui.pieces = null;
      setState(M.matrixToFlat(TEST_PUZZLE), true);
      flashOk('Loaded standardized test puzzle (optimal depth 14).');
    });
    e.reset.addEventListener('click', function () { setState(M.goal(ui.size), false); });
    e.solve.addEventListener('click', solve);
    e.undo.addEventListener('click', undo);
    e.save.addEventListener('click', save);
    e.load.addEventListener('click', load);
    e.play.addEventListener('click', play);
    e.pause.addEventListener('click', stopPlayback);
    e.step.addEventListener('click', function () { stopPlayback(); stepForward(); });
    e.replay.addEventListener('click', startPlayback);
    window.addEventListener('resize', function () { if (ui.state) positionTiles(false); });
  }

  var PuzzleUI = {
    init: function () {
      cacheEls();
      bind();
      ui.state = M.shuffle(ui.size);
      buildTiles();
      updateStatus();
      syncHeuristicVisibility();
    },
    onEnter: function () {
      App.Dashboard.attach($('dashboard-a'));
      App.Dashboard.clear(); // drop the other module's stale live cards
      if (ui.state) positionTiles(false);
    },
    onLeave: function () { stopPlayback(); }
  };

  App.PuzzleUI = PuzzleUI;
})(typeof window !== 'undefined' ? window : globalThis);
