# Strategic Learning & Decision History

Phase 25 turns an explicitly saved Phase 24 Stockfish comparison into a local strategic study record.

## What is stored

Each saved comparison row records its timestamp, root FEN, side to move, legal candidate UCI/SAN, candidate category and rationale, root/candidate scores, mover-perspective centipawn delta, verdict and search depth. Only rows from a completed comparison are saved, and saving requires an explicit user action.

Records are stored in browser-local persistence (Chrome extension local storage when running as an extension; localStorage in web development). The history is bounded to the latest 500 rows. No cloud account or external service is used.

## Learning dashboard

The dashboard aggregates candidate outcomes for pawn breaks, rook invasions and minor-piece development. It reports sample counts, verdict counts and mean numeric mover-perspective delta where available. A study recommendation is generated only when a category contains at least two unfavorable comparisons; otherwise the dashboard asks for a larger sample or recommends continuing varied review.

## Interpretation and limitations

An unfavorable result means the candidate's separately searched child position evaluated at least 0.30 pawns worse for the mover than the separately searched root position at the recorded bounded depth. It is an adverse engine shift, not proof of a human mistake or a strategic weakness. Search noise, horizon effects, candidate selection bias, opponent replies and mate-score transitions affect the result. Mate signals and unavailable scores are counted separately and are never converted into centipawn averages.

Use this feature for study and post-game review only. It does not provide live-game assistance or make moves.
