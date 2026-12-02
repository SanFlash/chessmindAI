# Phase 23 — Advanced Game Understanding & Strategic Planning

## Purpose

This phase adds a deterministic, local study layer that turns visible board features into strategic questions and candidate plans. It does not calculate an engine evaluation and does not claim a candidate is best.

## Signals

- **Pawn-break candidates:** legal pawn moves that capture an enemy pawn or approach an enemy pawn chain. SAN is generated from chess.js legal moves.
- **Weak-pawn targets:** pawns currently attacked by an enemy pawn without friendly-pawn support in the attack map.
- **Rook invasion candidates:** legal rook moves to the opponent's second rank (seventh rank for White, second rank for Black).
- **Piece-improvement review:** minor pieces still on their starting rank that have at least one legal move. This is a development reminder, not a move recommendation.
- **Wing activity:** attack-map counts in a limited region around the opposing king, split into king-side and queen-side bands.
- **Strategic plans:** concise prompts assembled only when one or more indicators exist.
- **Training prompts:** position-derived study questions in English and Hindi. They are prompts, not automatically graded exercises.

## UI

The Strategic Planning & Study panel appears below Phase 22 positional diagnostics. It shows both sides' candidates, activity counts, short plans and study questions. The language follows the existing explanation-language selector.

## Limitations

These are simplified geometric and legal-move heuristics. They do not account fully for pinned pieces, tactical exchanges, move order, tempo, long-term pawn breaks, king safety or engine search. A legal candidate may still be strategically poor or tactically losing. Wing activity is a raw attack-map count, not an attack probability. Verify concrete lines with Stockfish.

The feature is intended for study and post-game review. It must not be used as live-game assistance or move automation.
