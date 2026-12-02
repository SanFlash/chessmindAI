# Full-game engine review

## Pipeline

1. Load the game's mainline from the current chess.js history.
2. Replay the game from the standard initial position.
3. Ask the local Stockfish worker to evaluate the initial position.
4. Apply each recorded move and evaluate the resulting position.
5. Compare the two evaluations from the perspective of the player who made that move.
6. Emit a move-review row with the SAN move, grade, centipawn loss and board-event tags.

## Score perspective

Stockfish UCI scores are converted to White's perspective by the existing evaluation utility. Move loss is then calculated from the mover's perspective:

- White move: loss = evaluation before − evaluation after.
- Black move: loss = evaluation after − evaluation before.

Negative losses are clamped to zero. Mate scores are mapped to a large signed comparison value so that forced-mate transitions can be compared without pretending they are ordinary centipawn scores.

## Heuristic grades

| Estimated centipawn loss | Grade |
| ---: | --- |
| 0–20 | Best |
| 21–50 | Good |
| 51–100 | Inaccuracy |
| 101–200 | Mistake |
| Above 200 | Blunder |

These are transparent product heuristics. They are not official FIDE standards, and the result depends on engine depth, search settings, and position complexity. The interface explicitly calls the results approximate.

## Event tags

Captures, checks, promotions and checkmate are detected from the replayed legal game state. The current phase does not claim to detect forks, pins, skewers, discovered attacks, or hanging pieces. Those require separate validated tactical-analysis logic and should not be inferred from a principal variation alone.

## Runtime and limitations

- Full-game review evaluates the initial position plus every ply, so a long game requires many Stockfish searches.
- Review depth is capped at 12 to limit browser workload.
- The user can cancel an active review; changing the board also stops the active search and marks the review cancelled.
- Only the imported/current mainline is reviewed. Side variations and clock data are not evaluated.
- A missing engine score yields an unrated move rather than an invented grade.