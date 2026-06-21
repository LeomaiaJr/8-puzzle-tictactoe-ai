# Comparative Analysis Report

All numbers below come from this project's own implementation, measured with the
in-app performance dashboard and reproduced headlessly with `node tools/run-benchmarks.cjs`.

**Standardized instances**
- **Module A:** start `[[8,1,3],[4,0,2],[7,6,5]]`, goal `[[1,2,3],[4,5,6],[7,8,0]]` (optimal depth **14**).
- **Module B:** empty 3×3 board, AI plays first as **X**; metrics are for the **first move only**.

**Dashboard evidence**, captured live from the running app:

![Module A dashboard — BFS, Dijkstra and A* on the standardized test puzzle, nodes expanded side by side (A* 35, BFS 3,633, Dijkstra 5,085; all length 14)](screenshots/module-a-dashboard.png)

![Module B dashboard — Alpha-Beta's first move from the empty board: 20,865 nodes explored, 96.2% pruning efficiency](screenshots/module-b-dashboard.png)

| Module A solver | Nodes expanded | Solution length | Optimal? |
|---|---:|---:|:--:|
| BFS (blind) | 3,633 | 14 | yes |
| Dijkstra (UCS) | 5,085 | 14 | yes |
| **A\*** (Manhattan) | **35** | 14 | yes |
| Greedy Best-First (Manhattan) | 24 | 20 | no |
| IDA\* (Manhattan) | 181 | 14 | yes |

| Module B (first move) | Nodes explored |
|---|---:|
| Minimax | 549,945 |
| Alpha-Beta | 20,865 |
| **Pruning rate** | **96.2%** = (1 − 20,865 / 549,945) × 100 |

---

### 1. Structural comparison

Both problems are discrete state spaces explored with the same primitives — a
state, a successor function, and a terminal/goal test — so the same tree/graph
machinery applies. The fundamental difference is **who controls the next
state**. In the 8-puzzle a single agent controls *every* transition, so
"solving" means finding a **path** from the start to one fixed goal, and the
quality measure is path length. In Tic-Tac-Toe control **alternates** between two
opponents, so the tree has interleaved *max* (our) and *min* (their) layers;
"solving" means choosing a **policy** that yields the best **worst-case
outcome** (win/draw/loss), not a path. A second structural difference: 8-puzzle
states recur, so it is really a graph that needs a visited set to avoid cycles,
whereas a Tic-Tac-Toe game tree strictly fills the board and never repeats a
state.

### 2. Algorithm fit

A\* fits the 8-puzzle because it has a single agent, additive unit step costs, a
fixed goal, and an admissible heuristic (Manhattan) that estimates remaining
cost — exactly the ingredients A\* needs to minimise path cost. It does **not**
transfer to Tic-Tac-Toe: there is no single goal state to "approach" and no
cost-to-go to estimate, and crucially the opponent owns half the moves, so
minimising our own path is meaningless. Minimax fits Tic-Tac-Toe because it
explicitly models the adversary through alternating min/max layers, but it does
**not** naturally apply to the 8-puzzle: with no opponent there is no min layer
to minimise over, so minimax degenerates into ordinary exhaustive search and
buys nothing that BFS/A\* don't already provide.

### 3. Empirical comparison — Module A

Uninformed search expands thousands of nodes (BFS 3,633; Dijkstra 5,085) while
A\* with Manhattan expands just **35** — about a **100× reduction**. This is the
value of heuristic information made concrete: the heuristic focuses expansion
toward the goal instead of exploring breadth-first in every direction. IDA\*
reaches the same optimal 14-move solution with only 181 node visits and *linear*
memory, and Greedy is fastest of all (24 nodes) but pays for it with a
**suboptimal 20-move** solution — it chases low *h* with no regard for cost
already spent.

### 4. Empirical comparison — Module B

For the opening move Minimax visits **549,945** nodes (the full 3×3 game tree),
while Alpha-Beta returns the **identical** move visiting only **20,865** — a
**96.2%** reduction, roughly **26× fewer** nodes, with zero loss of optimality
because pruning only discards branches that cannot change the root value.

### 5. Trade-off analysis

| Algorithm | Complete | Optimal | Time | Space |
|---|---|---|---|---|
| BFS | Yes | Yes (unit cost) | O(b^d) | O(b^d) — stores the frontier |
| Dijkstra (UCS) | Yes | Yes | O(b^d) with a priority queue | O(b^d) |
| A\* | Yes | Yes (admissible h) | exponential worst case, but far fewer expansions in practice | O(b^d) — its main weakness |
| Greedy | No (can loop without a closed set) | No | low in practice, worst-case exponential | O(b^d) |
| IDA\* | Yes | Yes (admissible h) | re-expands nodes each iteration | **O(d)** — linear, its key advantage |
| Minimax | Yes (finite game) | Yes (optimal play) | O(b^m) | O(bm) |
| Alpha-Beta | Yes | Yes (same as Minimax) | O(b^{m/2}) with good ordering | O(bm) |

### Heuristic justification (admissibility)

Manhattan distance sums, over all tiles, the minimum number of horizontal and
vertical steps each tile needs to reach its goal cell. Because a single legal
move slides exactly one tile by exactly one cell, any move can reduce this sum
by **at most 1**, so the true number of moves to the goal can never be *less*
than the Manhattan sum — the heuristic never overestimates and is therefore
admissible (and A\* with it is optimal). Misplaced-tiles is likewise admissible:
every out-of-place tile needs at least one move, so it never exceeds the true
cost; it is just weaker (more nodes expanded) because it ignores distance.

### What surprised me

I expected the two uninformed searches to behave identically at unit cost, but
**Dijkstra expanded *more* nodes than BFS** (5,085 vs 3,633). The reason is
implementation-level: my BFS applies the goal test the moment a node is
*generated* and stops immediately, whereas uniform-cost search must wait until
the goal is *popped* from the priority queue, so it expands extra equal-depth
nodes that share the goal's cost. A reminder that two algorithms that are
"equivalent in theory" can still differ measurably depending on exactly when the
goal test fires.
