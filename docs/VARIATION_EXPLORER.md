# Variation Explorer Architecture

## Purpose

The variation explorer makes the engine's MultiPV principal variations usable as study branches. It does not run a second chess engine or infer human intent. Its input is the current FEN and the UCI lines emitted by the existing Stockfish worker.

## Data flow

1. The position analysis UI receives UCI info updates, grouped by MultiPV rank.
2. buildVariationLines sorts lines by rank and creates a fresh chess.js position for each line.
3. Every UCI token is syntax-checked and replayed through the legal move API.
4. The service emits SAN moves, first-move coordinates, the resulting FEN after that first move, score text, depth and a validity flag.
5. The UI renders each line and allows the user to apply its first move to the local board.

## Safety and correctness properties

- Each candidate line starts from the exact root FEN used for the engine request.
- Illegal or malformed moves invalidate the line; the service does not silently skip them.
- The UI refuses to apply a branch when the board FEN no longer matches the analyzed root.
- Applying a first move creates a new Chess instance and passes the move through chess.js legality validation.
- Scores retain their engine score kind: centipawn scores are labeled cp; mate scores use an M prefix.

## Limits

- A principal variation is a search result at a finite depth and can change with depth, engine settings and hardware.
- The UI applies only the first move; it does not automatically execute the rest of the line.
- This phase does not provide persistent variation trees, annotations, opening-book lookup or tablebase probing.
- It does not provide move advice in a live rated game; study and post-game workflows remain the supported use cases.

## Tests

The variation-explorer test suite verifies SAN conversion, resulting FEN, illegal-line handling and MultiPV ordering.
