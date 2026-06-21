# 8-Puzzle Solver & Tic-Tac-Toe AI

[![Live demo](https://img.shields.io/badge/live%20demo-online-2ea44f)](https://8-puzzle-tictactoe-ai.pages.dev)
![Vanilla JS](https://img.shields.io/badge/vanilla%20JS-no%20build-f7df1e)
![Tests](https://img.shields.io/badge/tests-41%20passing-2ea44f)
![License](https://img.shields.io/badge/license-MIT-blue)

A single-page app that puts two kinds of search next to each other: solving the
8-puzzle as one agent planning a path to a goal, and playing Tic-Tac-Toe as an
agent planning against an opponent. Both run on the same screen and report into
one shared performance dashboard, so you can watch the exact cost of each
approach (nodes expanded, decision time, pruning) on the same numbers.

Everything is written from scratch in plain HTML/CSS/JS. No frameworks, no search
libraries, no build step. Open `index.html` and it runs.

**Live demo:** https://8-puzzle-tictactoe-ai.pages.dev

> Coursework for Florida International University, **CAI4002 Artificial
> Intelligence** (section RVCC 1265).

![The performance dashboard comparing A*, BFS and Dijkstra on the same 8-puzzle: A* expands 35 nodes against BFS's 3,633 and Dijkstra's 5,085, all reaching the optimal 14-move solution](docs/screenshots/module-a-dashboard.png)

## The two modules

**8-Puzzle (single-agent search).** Slide tiles into order. Pick a strategy and
solve the same board with BFS, Dijkstra (uniform-cost), A\*, Greedy Best-First or
IDA\*, then compare them. You can shuffle, play by hand, watch the solver replay
its plan step by step, undo, and save or load a board. Works with numbered tiles
or a photo you slice into pieces. Runs on 3×3 and 4×4.

**Tic-Tac-Toe (adversarial search).** Play a perfect opponent, watch two AIs play
each other, or play a friend. The AI uses Minimax, with Alpha-Beta pruning as a
drop-in that returns the identical move while visiting a fraction of the nodes.
The dashboard shows how many nodes each one touched, so the pruning win is right
there in the numbers. Supports 3×3 (solved perfectly) and 4×4 k-in-a-row with a
depth-limited heuristic.

## Run it

The app needs nothing installed:

1. Open `index.html` in any modern browser (double-click works).
2. That's it. No build, no server, works offline.

If your browser blocks `file://` for some reason, serve it locally:

```bash
./run.sh          # http://localhost:8000 via python3 http.server
```

Tests and benchmarks run under Node:

```bash
node tools/run-tests.cjs        # 41 unit tests
node tools/run-benchmarks.cjs   # the standardized-instance numbers below
```

You can also open `tests/test-runner.html` in a browser to run the suite visually.

## Algorithms

**8-puzzle.** State is a flat array, blank is `0`, goal is `[1…n-1, 0]`.

| Algorithm | Idea | Optimal |
|---|---|:--:|
| BFS | blind breadth-first; goal-tests on generation | yes (unit cost) |
| Dijkstra / UCS | priority queue on path cost `g` | yes |
| A\* | priority queue on `f = g + h` | yes (admissible `h`) |
| Greedy Best-First | priority queue on `h` only | no |
| IDA\* | iterative-deepening A\* | yes, in linear memory |

Heuristics are Manhattan distance (default) and misplaced tiles, both admissible.
A single move slides one tile one cell, so neither heuristic can overestimate the
real distance to the goal, which is what keeps A\* optimal.

**Tic-Tac-Toe.** Terminal states score `+10` / `-10` / `0`, with search depth
subtracted so the AI takes the fastest win and the slowest loss. Minimax searches
the full game tree; Alpha-Beta prunes branches that cannot change the result.

## Benchmarks

Measured by this implementation with `node tools/run-benchmarks.cjs`. Module A
starts from `[[8,1,3],[4,0,2],[7,6,5]]` (optimal depth 14); Module B is the AI's
first move from an empty board.

| 8-puzzle solver | Nodes | Solution length | Optimal |
|---|---:|---:|:--:|
| BFS | 3,633 | 14 | yes |
| Dijkstra | 5,085 | 14 | yes |
| **A\*** | **35** | 14 | yes |
| Greedy | 24 | 20 | no |
| IDA\* | 181 | 14 | yes |

| Tic-Tac-Toe (first move) | Nodes |
|---|---:|
| Minimax | 549,945 |
| Alpha-Beta | 20,865 |
| **Pruning** | **96.2%** |

Two results stand out. A good heuristic cuts A\* from thousands of nodes to 35, a
roughly 100x reduction over blind search. And Alpha-Beta returns the same opening
move as Minimax after touching 96% fewer nodes. One quieter surprise: Dijkstra
expands more nodes than BFS here (5,085 vs 3,633), because BFS stops the moment it
generates the goal while uniform-cost search has to wait until the goal is popped.

The full write-up, with the reasoning behind each comparison and the dashboard
screenshots, is in **[docs/COMPARATIVE_ANALYSIS.md](docs/COMPARATIVE_ANALYSIS.md)**.

## How it's built

The one design rule is that every algorithm is a pure function with no UI in it.
That makes the solvers and the minimax search reusable straight from the Node test
harness, and it keeps the rendering code thin. Each file attaches to a single
global `App` object instead of using ES modules, which is what lets the whole
thing load over `file://` with plain `<script>` tags.

```
index.html              Single entry point: landing, both modules, dashboard mounts
css/                    Theme tokens, layout, and per-module styles
js/
  shared/               App namespace, MinHeap, hash router, metrics, dashboard,
                        theme toggle, Web-Audio sound, localStorage save/load
  module_a/             8-puzzle: model, heuristics, solvers, image slicer, UI
  module_b/             Tic-Tac-Toe: rules, evaluation, minimax + alpha-beta, UI
  app.js                Bootstrap: init systems, register routes
tests/                  Browser + Node unit tests (3+ per algorithm)
tools/                  Node harnesses for the tests and the benchmark numbers
docs/                   Comparative analysis report and dashboard screenshots
```

## Tests

41 unit tests, at least three per algorithm. They cover the heuristics, the puzzle
model and solvability rule, optimal path length for every solver, the game rules,
and Minimax/Alpha-Beta agreement plus the pruning count. Run them with
`node tools/run-tests.cjs` or open `tests/test-runner.html`.

## Features

- Five search strategies on the puzzle, two heuristics, and live metrics for each.
- Minimax and Alpha-Beta with the node counts shown side by side.
- One shared dashboard used by both modules, with a run-history table.
- Upload a photo and slice it into puzzle tiles.
- Step-by-step solve playback, manual play, undo, replay, and save/load.
- Dark and light themes, sliding-tile animations, and optional sound.
- 3×3 and 4×4 boards for both modules.

On 4×4 the blind searches hit a node cap and say so (use A\*/IDA\* there), and 4×4
Tic-Tac-Toe switches to depth-limited Minimax with the heuristic in
`evaluation.js`. The graded 3×3 instances are always solved exactly.

## License

MIT. See [LICENSE](LICENSE).
