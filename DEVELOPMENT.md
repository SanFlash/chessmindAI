# Development Guide

## Current state

The repository has been initialized with architecture and governance documentation. Executable extension and backend packages are not yet present.

## Implementation order

### 1. Extension shell
- Add a Vite + React + TypeScript package.
- Add Manifest V3 configuration and build output mapping.
- Implement popup and side-panel entry points.
- Add a safe message-passing contract between UI, service worker and content scripts.

### 2. Rules and board state
- Integrate chess.js behind a typed domain adapter.
- Add FEN/PGN parsing and validation.
- Add board orientation, move history, undo/redo and legal destination generation.
- Test castling, en passant, promotions, check, checkmate and stalemate.

### 3. Engine worker
- Pin a compatible Stockfish WASM distribution and document its license.
- Run it in a dedicated worker; do not block the UI thread.
- Implement UCI lifecycle: `uci`, `isready`, `position`, `go`, `stop`, `bestmove`.
- Parse Multi-PV and normalize mate scores and centipawn scores.
- Support timeouts, cancellation, worker restart and engine-unavailable states.

### 4. Intelligence
- Define versioned feature schemas and provenance.
- Extract features only from legitimately available and user-provided game data.
- Establish baselines and holdout evaluation before exposing personalized estimates.
- Calibrate probabilities (for example, with reliability curves and Brier score) on representative data.
- Fall back to clearly labeled provisional estimates when data is insufficient.

### 5. Fair-play enforcement
- Define a centralized operating-mode state machine.
- Make restricted live-game detection fail closed when uncertain.
- Disable recommendations and move automation in restricted contexts.
- Test detection and disablement on every supported host integration.
- Keep manual PGN/FEN analysis available in standalone analysis mode.

### 6. Backend and persistence
- Keep the engine usable without backend access.
- Use explicit opt-in for cloud sync and remote explanation.
- Validate request schemas and avoid storing unnecessary opponent identifiers.
- Document data deletion and retention behavior.

## Quality gates

A feature is complete only when:
- Type checks pass.
- Unit tests pass.
- Applicable integration/E2E tests pass.
- Security and privacy implications are reviewed.
- User-facing documentation is accurate.

Do not include fabricated demo media or simulated results in product documentation.
