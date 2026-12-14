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

The backgammon journal records complete snapshots, rolls, moves, AI decisions,
engine diagnostics and flagged turns in IndexedDB. Each profile has a separate
history. Undo, difficulty changes and legacy partial saves are excluded from
strength assessment. The journal can be exported as JSON from the game.

While the game is visible and online, pending journals sync on startup, on
reconnection, once per minute, after a finished game, and after flagging a turn.
Local records are retained; only a matching server acknowledgment marks a
revision synchronized. New events during an upload remain pending.

The private Supabase project uses an Edge Function with a random per-device
256-bit upload credential. Only its SHA-256 hash is stored with the records.
The Edge Function authenticates that write namespace itself, so its gateway JWT
check is disabled. Its server key stays in the Edge runtime. Browser roles have
no table read privileges and cannot call the internal ingestion RPC. RLS is
enabled with no browser policies intentionally. The public configuration contains
only the project URL and publishable key. Synthetic integration-test records are
under the separate `integration-test` profile and training mode.

Backgammon interactions include legal multi-die destinations, double-tap
bear-off and a per-profile, per-mode score reset. Combined routes must traverse
legal intermediate points and respect maximum dice use and bar-entry rules.
