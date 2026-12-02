# Phase 10 — Intelligent Chess Coach

## Scope

The coach adds an interactive puzzle loop using positions and principal variations captured in completed Stockfish reviews. Phase 11 extends the original single-move check into short multi-move line drills. It does not fetch puzzles from third parties, run a language model, or claim a calibrated playing-strength rating.

## Adaptive puzzle flow

- Exercises come from reviewed moves with a stored pre-move FEN, centipawn-loss observation and up to five legal SAN plies from the engine principal variation.
- Difficulty bands are transparent heuristics: easy (up to 100 cp loss), medium (101–200), hard (above 200).
- The first three solved exercises prefer easy positions; solves 3–7 prefer medium; eight or more prefer hard. If the preferred band is exhausted, the selector falls back to another available band.
- The player enters the first move and subsequent player turns from the stored PV. The intervening opponent replies are replayed automatically. A line is capped at five plies (up to three player decisions).
- Other legal moves are not automatically scored as equivalent. The stored PV is a finite-depth reference line, not proof that alternatives are bad or that the line is forced.
- Incorrect moves leave the board unchanged and count as failed attempts. Completing the full stored line counts as one solved exercise. The daily streak increments at most once per local calendar date and resets after a missed calendar day when the next solve is recorded.

## Explanations

The short decision explanation states the actual move, the engine PV reference move, the review's approximate grade and centipawn loss. It is intentionally conservative: it does not invent a tactical motif or claim to explain all reasons behind an engine evaluation.

## Privacy and limitations

Progress is stored locally in Chrome storage or development localStorage. It is not synchronized. Difficulty is based on centipawn loss, not player Elo. Streaks are engagement counters, not evidence of chess improvement. Older saved reviews without a continuation array fall back to the original first-move exercise. The line is bounded to five plies and is not a tablebase proof or forced-mate certificate. Clear coach progress resets counters but leaves completed review records intact.
