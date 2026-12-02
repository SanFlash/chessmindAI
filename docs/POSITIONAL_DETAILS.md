# Phase 22 — Deeper Positional Diagnostics

## Added signals
- **Bishop pair:** detects whether a side retains at least two bishops.
- **Bad-bishop candidates:** identifies a bishop with at least three friendly pawns on its square colour and no more than seven geometrically reachable ray squares. This is a deliberately conservative structural flag, not a verdict on bishop quality.
- **Central space:** counts central squares in the opponent half currently controlled by the side's attack map.
- **Advanced central pawns:** records friendly central pawns that have advanced into the defined central band.
- **Piece coordination:** counts defended friendly non-king pieces and defended minor pieces.
- **King exposure:** counts enemy attack-map pressure in the king's surrounding 3×3 zone and adjacent king files without a friendly pawn.

## Interpretation
These are explanatory geometric and structural indicators. The module does not produce centipawn scores, probabilities, or move recommendations. Attack maps may include pinned pieces and do not prove a square or piece is tactically safe.

## Limitations
It does not fully model bishop colour-complex strategy, blocked pawn chains, piece exchanges, tactical threats, king escape squares, mating nets, or long-term plans. Use Stockfish for concrete evaluation and legal principal variations. Use Syzygy for covered tablebase positions.

## Privacy and fair play
The service analyzes the supplied FEN locally. It makes no network requests and is intended for study and post-game review, not assistance during live rated games.
