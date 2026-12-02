# Phase 16 — Personalized Training & Spaced Repetition

## Purpose

Phase 16 turns positions from completed Stockfish game reviews into a small revision queue. It schedules previously reviewed mistakes for another attempt instead of treating every exercise as a one-time puzzle.

## Queue behavior

- Exercises are drawn from the current evidence-backed training plan and its highest-loss reviewed positions.
- An exercise with no schedule record is due immediately.
- The queue prioritizes overdue positions, then higher centipawn-loss positions.
- The dashboard shows due-now, upcoming and reviewed-today counts.
- Starting the next due revision loads its saved FEN and activates the existing multi-move coach.
- Completing the stored engine continuation records a successful recall.
- An incorrect move records a failed recall.

## Spaced-repetition interval

The scheduler is an SM-2-inspired heuristic:
- First successful recall: due in 1 day.
- Second consecutive successful recall: due in 3 days.
- Later successful recalls: multiply the previous interval by an ease factor.
- Failed recall (quality below 3): reset repetitions and schedule again in 1 day.
- Ease factor is bounded below by 1.3.

This is a transparent scheduling heuristic, not a validated learning-science guarantee or a measure of chess strength.

## Local persistence

Schedule progress is stored in Chrome local storage (or localStorage during browser development) under a versioned key. It contains per-exercise repetition count, interval, ease factor, due date, last review date, attempts and successful recalls. No data is sent to a server.

## Current scope and limitations

- The existing training-plan generator currently surfaces up to five highest-loss exercises. The scheduler operates on that available exercise set; adding more reviewed games can change the active set.
- Schedule state for exercises not currently in the active set is retained locally but is not shown in the due queue until the exercise is available again.
- The existing coach validates the recorded Stockfish principal-variation continuation. It does not yet accept every objectively equivalent move.
- A review counts as successful only when the full stored continuation is completed.
- Browser-level manual testing remains necessary after CI.

## Tests

Unit tests cover unseen exercises, successful interval growth, failed-recall reset, overdue prioritization and daily activity counts.
