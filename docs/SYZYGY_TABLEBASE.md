# Advanced Endgame Solver & Syzygy Tablebase — Phase 20

## What is implemented
Phase 20 adds an on-demand standard-chess Syzygy probe through the public Lichess tablebase endpoint:
- Position result category and normalized practical outcome (win/draw/loss/unknown).
- DTZ and precise-DTZ fields when supplied by the provider.
- Provider best-first legal move candidates with SAN, category, DTZ, zeroing and checkmate metadata.
- Every returned UCI move is replayed against the submitted FEN with chess.js; invalid or malformed moves are discarded.
- Explicit handling for unsupported material, retained castling rights, uncovered positions, rate limits, provider failures and malformed responses.
- A UI action probes the current position and rejects stale responses if the board changes while the request is in flight.

## Provider and coverage
The adapter uses the Lichess standard tablebase endpoint: `https://tablebase.lichess.org/standard`. Lichess documents the `fen` query and response categories/move list. The complete standard Syzygy coverage is limited to positions with up to seven pieces; this application enforces that bound before making a request. The provider may return 404 when the requested position or required table data is unavailable.

## Rules and interpretation
- The app blocks probing when castling rights remain, because tablebase positions do not model castling rights.
- `win` / `syzygy-win` map to win; `loss` / `syzygy-loss` map to loss; `draw`, `cursed-win` and `blessed-loss` map to draw under the 50-move rule; ambiguous categories remain unknown.
- DTZ means distance to zeroing (pawn move or capture) under Syzygy's 50-move-rule-aware semantics. It is not distance to checkmate.
- The returned first move is provider-ranked tablebase guidance, not an instruction to play it. Moves remain for study and post-game review only.
- The UI never labels an uncovered position as a draw or invents a result when the provider is unavailable.

## Privacy and network behavior
The probe is user-triggered, sends only the current FEN to Lichess, and does not send game PGNs, usernames, account credentials or stored training history. Core board and Stockfish analysis remain local. The extension manifest grants host access only to `https://tablebase.lichess.org/*` for this explicit feature.

## Known limitations
- Network connectivity is required for tablebase probes.
- Coverage is limited to the provider's available standard tables (the adapter caps material at seven pieces).
- Castling-rights positions are intentionally not probed.
- Provider ranking and DTZ are exposed as returned; this feature does not reconstruct full optimal lines or claim an independent proof.
- Browser-level manual testing and provider live-availability testing are still required.

## Verification
Unit tests cover successful parsing, legal-move validation, 50-move category normalization, piece-count and castling gates, uncovered positions, rate limits, malformed responses and network failures.
