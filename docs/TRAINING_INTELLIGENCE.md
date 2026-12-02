# Training Intelligence

## Purpose

Phase 9 turns completed Stockfish game reviews into a local, evidence-backed training plan. It does not infer a player's personality, invent tactical motifs, or claim a skill rating.

## Data captured

When a full-game review completes, CHESSMIND stores the move number, side, actual SAN move, position FEN before the move, engine principal-variation first move (when available), approximate move grade and centipawn loss. The completed review is stored locally. The extension retains the most recent 25 completed reviews.

## Training plan

The dashboard can filter the review history to White, Black or both sides. It summarizes move grades, rated-move centipawn-loss average and the distribution of high-loss decisions by broad game phase:
- Opening: moves 1–10
- Middlegame: moves 11–30
- Endgame: move 31 onward

Recommendations are generated only from observed review counts. Repeated phase-specific recommendations require at least two mistakes/blunders in that phase. A sample under three completed games is labelled as a baseline rather than a recurring trend.

## Practice positions

The five highest-loss positions with an available engine principal-variation first move are offered as replay exercises. **Load position** returns the board to the exact FEN before the move. The user can think through the position before selecting **Reveal engine move**. The revealed move is the first move of the engine PV at the review depth; it is an analysis aid, not an exhaustive proof of the only good move.

## Limitations

- Results depend on Stockfish depth and the existing approximate centipawn-loss grading thresholds.
- Game phase boundaries are simple move-number heuristics, not chess theory classification.
- The engine's first PV move is a reference answer, not a complete explanation or guaranteed unique solution.
- No tactical motif is inferred from centipawn loss alone.
- Only completed reviews are saved; cancelled and failed reviews are not added to the training history.
- Review records are stored locally in Chrome storage or localStorage. **Clear training history** deletes these records.
- Training metrics are descriptive. They are not an Elo estimate, validated coaching assessment or promise of improvement.
