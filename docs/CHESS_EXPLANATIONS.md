# Phase 17 — AI Chess Explanation Engine

## Purpose

Phase 17 adds an explanation layer for a selected Stockfish principal variation. The feature is deliberately engine-grounded and transparent: it converts the engine's legal UCI line into SAN and reports verifiable facts from the board position.

## User experience

- Select a legal MultiPV line in the Variation Explorer.
- The explanation panel displays the first move, line rank, search depth and supplied engine score.
- Board-derived facts can identify captures, checks, checkmate, castling, promotion, minor-piece development, central-square occupation and material changes.
- The legal principal variation is shown as a short SAN continuation (up to eight plies).
- Explanations can be displayed in English or Hindi.

## Evidence and trust model

The explanation service uses:
1. The exact FEN used for the engine search.
2. The selected Stockfish principal variation.
3. The engine's reported rank, depth and score (when available).
4. Legal move application and board state before/after the move.

It does not send positions to a cloud LLM, invent tactical motifs, claim to expose Stockfish's internal neural-network reasoning, or state that a move is uniquely best. A line's rank is only the engine's ordering at the reported search depth. Material and positional facts are explanatory signals, not a complete proof of strategic intent.

## Current limitations

- This is a deterministic, evidence-based explanation layer, not free-form generative AI.
- It identifies a bounded set of directly verifiable move facts; it does not yet explain quiet prophylaxis, long-term plans, forced tactical sequences or all defensive resources.
- The material summary is intentionally simple and does not evaluate positional compensation.
- Hindi strings are concise user-facing translations; chess notation remains standard SAN.
- Manual Chrome interaction and visual QA remain outstanding.

## Tests

Unit tests cover legal PV conversion, central-square occupation, check detection, English/Hindi output and invalid move rejection.
