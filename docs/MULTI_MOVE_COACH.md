# Phase 11 — Multi-move engine-line coach

## What changed

Completed Stockfish game reviews now preserve up to five legal SAN plies from the engine's principal variation for each reviewed position. Training exercises carry that continuation into the adaptive coach.

A puzzle now works as a short line drill:

1. The player enters the first move from the stored engine PV.
2. CHESSMIND applies the recorded opponent reply automatically.
3. The player enters the next move in the same PV.
4. The sequence continues for up to three player decisions (five total plies).
5. A wrong move leaves the board unchanged and records a failed attempt. A completed line records one solved exercise and updates the daily streak.

Older locally saved reviews remain usable: if they do not contain a continuation array, the coach falls back to the stored first PV move.

## Data and correctness boundaries

- The continuation is the PV reported by the configured Stockfish build at the review search depth, converted to SAN by replaying legal moves with chess.js.
- The coach stores no line that could not be legally replayed while converting the PV.
- Only the player's turns are entered manually; the intervening engine-side moves are replayed automatically from the same stored PV.
- The line is a finite-depth engine reference, not a forced-mate proof, a tablebase result, or a claim that every alternative move is inferior.
- The five-ply cap keeps each exercise short and bounded. It does not establish that the position is tactically solved beyond the displayed continuation.
- The existing difficulty bands remain centipawn-loss heuristics. They are not Elo estimates.

## Validation

Unit tests verify that training exercises retain the complete bounded SAN continuation. The full CI workflow additionally checks TypeScript, all Vitest suites, the production extension build, Stockfish assets and artifact packaging.

Manual unpacked-extension testing in Chrome remains necessary to verify board interaction and browser-specific worker behavior.
