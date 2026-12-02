# Phase 21 — Strategic Intelligence & Positional Evaluation

## Scope
This module adds a deterministic, local, descriptive scan of positional features. It is deliberately separate from Stockfish centipawn evaluation and from Syzygy tablebase results.

## Signals
- **Pawn structure:** doubled and isolated pawn squares, passed-pawn candidates, and pawn-island count.
- **Weak-square candidates:** squares in the opponent's half not controlled by the side's pawns and not lying ahead on a file occupied by one of its pawns.
- **Outposts:** advanced friendly knights/bishops supported by a friendly pawn and not challengeable by an enemy pawn on an adjacent file.
- **Files:** open and side-relative semi-open files, plus friendly rooks currently placed on those files.
- **King shelter:** nearby friendly pawn count on the next two forward ranks and enemy attack-map pressure in the king's surrounding 3×3 zone.
- **Board control:** number of squares attacked by at least one friendly piece, including defended/occupied squares.

## Indicator balance
The panel reports a transparent count-based indicator label. Passed pawns and outposts contribute two indicators; rook placement on open/semi-open files contributes one; doubled and isolated pawns each subtract one. This is not a calibrated chess score and must not be interpreted as an advantage in centipawns, expected score, or win probability.

## Important limitations
- Pawn-structure classifications are simplified; backward pawns and dynamic pawn breaks are not adjudicated.
- A passed-pawn candidate is based on enemy pawn placement only; pieces and king races may still stop it.
- Weak squares and outposts are structural candidates, not proof that a piece can safely occupy or hold a square.
- Attack maps are geometric and can include pinned pieces or defended/occupied squares; king-zone pressure is not a mating-attack detector.
- Mobility, piece coordination, tempo, space, color-complex weaknesses, and concrete tactical exchanges are not fully evaluated.
- Use Stockfish for concrete evaluation and legal variations. Use Syzygy for covered tablebase positions.

## Privacy and fair play
The analysis runs locally from the current FEN. It does not send positions to a provider. Intended for study and post-game review, not live rated-game assistance.
