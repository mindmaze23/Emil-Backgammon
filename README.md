# Emil-Backgammon

Offline games for Emil and family: backgammon, chess and checkers.

Backgammon level 10 uses a dedicated Web Worker with a 6-second search budget.
It ranks complete legal turns, weights all 21 distinct dice pairs (36 outcomes),
and progressively searches the opponent's replies and subsequent turns.
The first reply layer considers every legal response for up to 24 root positions;
deeper layers selectively expand the two best responses at each decision.
Only completed comparisons replace the current best move. A forced move or win
can finish sooner. This is a heuristic opponent, not a tournament-rated engine.
Levels 1–9 and the other games retain their existing search algorithms.

Run the dependency-free rules, scoring, worker and cancellation checks:

```sh
node --test tests/*.test.cjs
```
