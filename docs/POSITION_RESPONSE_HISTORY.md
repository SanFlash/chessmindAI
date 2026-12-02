# Position-Specific Response History

## Purpose
This feature retrieves moves a selected player actually played from the same current board position in user-supplied PGN games. It does not train a prediction model.

## Captured observations
For each move: player name, side to move, FEN immediately before the move, SAN, UCI, move number and recorded game result. No accounts, credentials, live-game scraping or external opponent data are used.

## Matching
The position key uses the first four FEN fields: piece placement, side to move, castling rights and en-passant target. Move counters are ignored. This preserves legal-move-relevant state while ignoring counters. It does not perform symmetry matching or opening-prefix similarity.

## Display
- Observations: matching moves for the selected player and position.
- Observed share: candidate count divided by all matching observations.
- Result counts: outcomes for the games in which the move occurred; unfinished games count for frequency only.
- Sample labels are descriptive, not statistical confidence intervals.

Observed share is not the probability of the next move. The feature does not model rating, time control, recency, opponent strength, selection bias or changing style. No calibration, held-out validation or accuracy claim is made. A missing position returns no candidates. Player aliases remain separate. Intended for study and post-game review, not prohibited live-game assistance.

## Phase 8 — Leakage-free offline validation

The **Run validation** control performs leave-one-game-out backtesting for the selected player. For each move in each held-out game, all observations from that entire game are excluded. Only exact-position observations from other games can contribute to the model. Legal moves are generated from the position, and Laplace smoothing assigns nonzero probability across the legal move set.

Reported metrics:
- **Coverage:** held-out player moves with at least one matching training position, divided by all held-out player moves.
- **Top-1 / Top-3 hit rate:** share of evaluated moves where the actual move ranked first / in the first three candidates.
- **Mean log loss:** negative log probability assigned to the actual move; lower is better.
- **Mean Brier score:** multiclass squared probability error over legal moves; lower is better.

The metrics are shown alongside the number of scored moves and unique positions. Samples under 20 scored moves are explicitly marked preliminary. Coverage is essential: accuracy on a tiny subset must not be presented as performance across all moves. These results are retrospective and corpus-specific; they do not establish future-game accuracy. This is an evaluation of a smoothed frequency baseline, not a learned neural model.
