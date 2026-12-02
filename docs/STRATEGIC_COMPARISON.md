# Phase 24 — Strategic Candidate Validation & Plan Comparison

## Purpose

Phase 23 identifies strategic candidates from board geometry and legal moves. Phase 24 adds an optional Stockfish comparison so a user can inspect whether a candidate holds up in a bounded engine search.

## Workflow

1. Collect up to five legal candidates for the side to move.
2. Candidate categories are pawn-break moves, rook moves to the opponent's second rank, and minor-piece development moves.
3. Evaluate the root position with Stockfish.
4. Apply each candidate legally with chess.js and evaluate the resulting position independently.
5. Normalize both scores to White's perspective, then calculate a centipawn delta from the moving side's perspective.
6. Label a candidate favorable (+0.30 pawns or more), stable (between -0.30 and +0.30), or unfavorable (-0.30 pawns or less).
7. If either score is a mate score, show a mate-signal label rather than inventing a centipawn delta.

## Controls and limits

- The UI compares no more than five candidates per run.
- Search depth is capped at 10 for this workflow.
- Comparison is sequential on the existing local Stockfish worker.
- A position change cancels the in-flight comparison and clears stale results.
- The user can cancel a comparison manually.
- Other active Stockfish workflows block starting a comparison.

## Interpretation

The root and child positions are searched independently. The displayed difference is an engine-score change, not a proof that the candidate is forced, strategically correct, or best at deeper search. Search instability, horizon effects, the opponent's replies and mate-score transitions can change the result. A stable label means the scores are within the chosen threshold, not that the move is objectively equal.

This feature is intended for study and post-game review only. It does not make moves or provide live-game assistance.
