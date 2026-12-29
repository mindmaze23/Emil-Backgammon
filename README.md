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

## Public play and the magic door

The default mode has no family selector. `family-access.js` validates a shared
family PIN through `club-family` and stores an expiring opaque session. PIN
hashes and salts live only in the new, server-only `club_family_config` table.
Family profiles, including `mom`, are returned only after authentication.
A previously verified session also enables local family games offline until its
expiry; first entry through the door requires internet. This gates family mode
and server uploads; browser storage on a shared physical device is not encrypted.

Public scores and lesson progress use their own storage namespace. The existing
Emil and other family storage keys remain compatible. The new collectors
`club-journal` and `club-practice` enforce the audience and family session on the
server. Their tables have RLS and no browser read grants. Existing production
collectors and tables are preserved. Disabling analytics stops new practice
collection and all uploads; local gameplay and backgammon history still work.

Maya is linked inside each game, never on the launcher. Chess retains its
10 lessons and 30 exercises. Backgammon and the app's short-king checkers variant
now each have 10 lessons and 30 tasks, mixing legal board moves and questions.
All progress is per profile and game. The 60 new tasks are checked against the
actual engines and run through the interaction handlers in tests.

`maya-voice.js` shares one recording manifest across all three games. Until the
Shira pack is approved and produced, it explicitly labels device TTS as temporary.
A ready recording pack never falls back to another voice for a missing clip.
Run `node scripts/maya-recording-script.cjs` to regenerate the complete deduplicated
recording script and estimate in `production/`. No paid speech generation has
been submitted. The current estimate is 236 clips, 9,652 characters and 1,230
Kolbo credits at 5 credits per started 100 characters **per clip**. Actual charges
and retakes must be checked at production time.

## Cheers (cheers.html)

Two phones, each a glass of water, and one fish. A clink of both phones within a
second makes the fish jump to the other glass. The room is a random 12-character
code in the link and holds two players. Bumps and the fish's place travel through
Supabase Realtime broadcast; there are no names, text, accounts or stored records,
and the page needs no family login. `cheers-core.js` holds the room rules, the
motion meter and the QR code. The holder of the fish decides each jump, and the
highest version number wins, so both sides agree after a reload or a lost message.
Phones without motion access use the on-screen button, pressed on both sides.
The picture is drawn by `cheers/scene.js` (Three.js: a modelled goldfish, refraction,
caustics, drops). Rebuild `cheers-scene.js` with `(cd parkour && npm ci) && node cheers/build.mjs`.

Throwing: both players point the backs of their phones at each other and press once.
That relates the two orientation sensors (no compass, Bluetooth or location is used).
A swipe up throws; 1.5 seconds later the catcher's phone checks that the two phones
face each other within 22 degrees. If not, the fish returns to the thrower. Distance
is not measured, and a catcher who turns away counts as out of place.

## Losing chess (#antichess)

Opened from the chess screen. `anti.js` holds the rules and the search. Captures are
compulsory, the king is an ordinary piece, and a side with no pieces or no move wins.
Move generation matches the published perft counts to depth 5. The eight exercises
are checked by exhaustive search in `tests/anti.test.cjs`. Scores are kept per profile.
