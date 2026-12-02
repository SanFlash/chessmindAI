# Endgame Intelligence — Phase 19

## Scope
Phase 19 adds deterministic, local endgame descriptors from the current legal FEN:
- Simplified material buckets: bare kings, king-and-pawn, rook, minor-piece, queen, mixed and not-endgame.
- Material inventory by side.
- Passed-pawn candidates based on opposing pawn placement on the same/adjacent files.
- Promotion distance, straight-file obstruction and opposing-king distance to the promotion square.
- Simple direct/diagonal king-opposition geometry.
- Explicit tablebase provider status.

## Important limits
This is a heuristic study aid, not a tablebase or a complete endgame solver. Passed-pawn detection considers pawn challenges but does not calculate captures by pieces, king blocks, en-passant subtleties, or forced promotion. Promotion distance is a count of pawn advances, not a tempo proof. King distance is Chebyshev distance and does not model legal paths, opposition races or move order. Opposition is reported only as simple aligned-two-square geometry; the side-to-move flag is not a zugzwang proof. Material buckets are intentionally simplified.

## Syzygy status
Syzygy is **not integrated** in this phase. No WDL (win/draw/loss), DTZ or best tablebase move is fabricated. A future provider must verify supported piece-count limits, probe errors, rule-50 handling, en-passant state, castling rights and source attribution before exposing tablebase results.

## Verification
The unit tests cover material classification, passed-pawn detection, promotion distance, direct opposition geometry and honest tablebase-unavailable reporting.
