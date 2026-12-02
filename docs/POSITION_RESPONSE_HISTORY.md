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
