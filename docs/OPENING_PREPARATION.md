# Phase 14 — Engine-Verified Opening Preparation

## Purpose

Phase 14 adds an on-demand Stockfish review for each recorded opening line in the selected player's PGN-derived repertoire. It compares each recorded move with an engine evaluation of the position immediately before and after that move.

## Workflow

1. Select a player profile with at least one complete recorded opening line.
2. Choose **Review with Stockfish** on a line.
3. The app replays the line from the standard chess starting position.
4. For each ply, it requests a Stockfish evaluation of the pre-move position, captures the first legal SAN move in the engine principal variation when available, applies the recorded SAN move, and evaluates the resulting position.
5. It calculates the played move's evaluation loss from the moving side's perspective and displays the approximate grade, centipawn loss and engine's top move.
6. Progress is shown as the line is evaluated; the user can cancel the review.

## Evaluation semantics

- Engine scores are normalized to White's perspective before move-loss classification.
- Move loss is then measured from the side that made the move.
- Existing heuristic bands are reused: best (0–20 cp), good (21–50), inaccuracy (51–100), mistake (101–200), blunder (>200).
- If either position lacks a usable engine score, the move remains unrated.
- Analysis depth is capped at 12 for this workflow, matching the full-game review safety cap.
- The displayed engine move is the first move in the latest reported principal variation. It is not a guarantee that the recorded alternative is strategically inferior at every deeper search.

## Important limitations

- This review runs only on the first four full moves retained by the Phase 12 repertoire summary (up to eight plies).
- The current implementation replays from the standard starting position. Custom-start PGN lines are not eligible for this opening review workflow.
- Engine results depend on the bundled Stockfish 19 lite single-threaded build, chosen depth, hardware and available search time.
- Centipawn-loss grades are approximate heuristics, not official chess classifications or an opening-theory verdict.
- The review is on demand and is not persisted as a separate training history in this phase.
- This feature is intended for study and post-game preparation, not real-time assistance during restricted rated games.

## Verification

Unit tests cover White and Black perspective handling, unrated positions and illegal SAN rejection. CI validates type safety, unit tests, production packaging and Stockfish assets. Manual verification in a loaded Chromium extension remains necessary.
