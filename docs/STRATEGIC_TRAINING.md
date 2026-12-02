# Strategic Pattern Recognition & Adaptive Training

Phase 26 turns saved Phase 25 candidate comparisons into replay exercises.

## Exercise construction

Records are grouped by exact root FEN and search depth. Only finite numeric mover-perspective centipawn deltas are eligible. Each exercise requires at least two distinct candidates that are still legal in the stored root position and whose SAN matches the stored SAN. The choices are presented without engine verdict labels. The answer key is the candidate with the highest recorded mover-perspective delta among the saved candidates in that group.

## Progress

Attempts, correct answers, per-exercise streaks, last attempt time and last selected move are stored locally. Overall accuracy is calculated from all recorded attempts. A wrong answer resets that exercise's streak; a correct answer increments it.

## Interpretation

This is a closed-set comparison drill, not a full legal-move puzzle and not a claim that the selected answer is objectively best. It compares only the candidates previously saved by the user, using the original bounded-depth searches. Search noise, horizon effects, candidate selection bias and opponent replies remain relevant. Positions without at least two valid numeric candidates do not produce exercises.

The board can be loaded with a replay position for further study. The workflow is for study and post-game review only; it does not assist live rated play or make moves.
