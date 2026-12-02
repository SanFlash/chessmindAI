# Phase 10 — Intelligent Chess Coach

## Scope

The coach adds an interactive puzzle loop using positions already captured in completed Stockfish reviews. It does not fetch puzzles from third parties, run a language model, or claim a calibrated playing-strength rating.

## Adaptive puzzle flow

- Exercises come from reviewed moves with a stored pre-move FEN, centipawn-loss observation and first move of the engine principal variation.
- Difficulty bands are transparent heuristics: easy (up to 100 cp loss), medium (101–200), hard (above 200).
- The first three solved exercises prefer easy positions; solves 3–7 prefer medium; eight or more prefer hard. If the preferred band is exhausted, the selector falls back to another available band.
- The board accepts the recorded engine PV first move as the expected answer. Other legal moves are not automatically scored as equivalent; a PV first move is a single reference answer, not proof that alternatives are bad.
- Correct/incorrect attempts update local aggregate progress. The daily streak increments at most once per local calendar date and resets after a missed calendar day when the next solve is recorded.

## Explanations

The short decision explanation states the actual move, the engine PV reference move, the review's approximate grade and centipawn loss. It is intentionally conservative: it does not invent a tactical motif or claim to explain all reasons behind an engine evaluation.

## Privacy and limitations

Progress is stored locally in Chrome storage or development localStorage. It is not synchronized. Difficulty is based on centipawn loss, not player Elo. Streaks are engagement counters, not evidence of chess improvement. The board puzzle validates against one engine PV move only. Clear coach progress resets counters but leaves completed review records intact.
