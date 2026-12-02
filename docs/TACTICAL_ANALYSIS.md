# Tactical analysis architecture

## Scope

Phase 4 provides transparent board-pattern candidates. It does not claim to prove a forced tactical win. The module is deliberately deterministic and local; it does not call an LLM or rely on remote game data.

## Detectors

### Fork candidate

For each occupied square, the detector asks the chess.js attack map which enemy pieces are attacked by the piece on that square. A candidate is emitted when at least two enemy targets of knight/bishop value or higher are attacked and at least one target is a rook, queen or king.

### Absolute pin

Eight rays are scanned outward from each king. A pin candidate is emitted when the first occupied square belongs to the king's side and the next occupied square belongs to the opponent and contains a rook/queen on an orthogonal ray or bishop/queen on a diagonal ray.

### Skewer candidate

Eight rays are scanned outward from each bishop, rook and queen. A candidate is emitted when the first occupied square is an enemy rook or queen and the next occupied square on that ray is the enemy king.

### Discovered attack

When the previous position is available, enemy rook, queen and king targets are compared against the current attack map. A same-square friendly bishop, rook or queen is reported when it newly attacks the target. A bare FEN has no previous-position context, so this detector cannot run for that input.

### Loose piece

A non-pawn, non-king piece is marked loose when the opponent attack map contains at least one attacker and its own side has no defenders in the attack map. This is not equivalent to a forced material win or a tactically undefendable piece.

## UI semantics

The UI labels fork and skewer outputs as candidates. Each finding shows the attacking square, target squares, side and a short explanation. No finding is described as a guaranteed win.

## Known limitations

- Attack maps are not a complete tactical search. They do not fully model pinned attackers, exchanges, move order, intermediate checks or defensive resources.
- The current pin detector reports geometric absolute pins, not relative pins.
- The skewer detector uses a deliberately narrow king-behind-major-piece pattern.
- Discovered attacks are inferred by comparing attack maps at the same target square; the module does not prove that the intervening move was the sole tactical cause.
- Loose-piece detection excludes pawns and kings and only tests whether the piece is attacked and has zero defenders.
- Engine-backed tactical validation, exchange evaluation and forced-line verification are future work.