# Chess engine integration status

## Implemented in the foundation

- Typed UCI info parser for depth, selective depth, Multi-PV index, score, nodes, NPS, elapsed time and principal variation.
- Typed bestmove parser, including optional ponder move.
- Unit-test cases for UCI parsing.

## Not yet integrated

- A pinned Stockfish WASM distribution and its license notices.
- Worker bootstrap and asset packaging for Manifest V3.
- UCI command lifecycle, cancellation, timeouts and crash recovery.
- Applying engine PV moves to a cloned chess position and validating every move.
- Evaluation perspective normalization and mate-score presentation.

The dashboard intentionally displays Engine not connected until a real, locally packaged Stockfish worker is available. No placeholder move or fabricated evaluation is presented as engine output.
