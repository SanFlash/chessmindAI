# Phase 18 — Advanced Tactical Pattern Recognition

## Purpose

Phase 18 extends the local tactical candidate scanner with additional patterns derived from the current legal board state and, where required, the immediately previous FEN. Findings are prompts for study, not proof of a forced win.

## Detected motifs

| Motif | Evidence used | Confidence label |
|---|---|---|
| Fork candidate | One piece attacks multiple valuable enemy pieces, including a rook, queen or king | Attack map |
| Absolute pin | A friendly blocker lies between its king and an enemy compatible slider | Geometric |
| Skewer candidate | A slider attacks a high-value enemy piece with its king behind it | Geometric |
| Discovered attack | A friendly slider newly attacks a valuable target after the last move | Attack map |
| Loose piece | A non-pawn, non-king piece is attacked and has no friendly defenders | Attack map |
| Double check | Two or more distinct enemy pieces attack the side-to-move king | Attack map |
| Overloaded defender | One piece is the sole defender of two or more valuable pieces which are under attack | Attack map |
| Removal-of-defender candidate | The sole defender of an attacked valuable piece is itself attacked | Attack map |
| Clearance candidate | The last move vacated a square on a newly opened friendly slider ray to a valuable target | Geometric |

## Confidence semantics

- **Geometric** means the motif follows from piece alignment and intervening squares.
- **Attack map** means the motif follows from chess.js attack-map queries in the current position.
- Neither label is a probability, engine evaluation, or tactical certainty.

## Limitations

- Attack-map queries are not a complete tactical solver. Pins, legal recaptures, move order, intermediate moves, and defensive resources can change whether a candidate is sound.
- Overloaded-defender and removal-of-defender findings are structural candidates; the service does not calculate whether the defender can move, capture, or counterattack profitably.
- Double-check detection counts distinct attackers of the checked king; it does not prove checkmate or enumerate all legal evasions.
- Clearance candidates require the previous FEN and only identify a newly opened slider line with a vacated square on that ray.
- Imported standalone FEN positions have no previous move context, so discovered-attack and clearance findings are unavailable.
- The scanner does not yet implement full semantic detection for zwischenzug, decoy, deflection, interference, back-rank combinations or forced mating nets. These require dedicated legal-sequence and engine validation, not simple pattern labels.

## Tests

Unit tests cover the original five motifs plus double check, overloaded defenders, removal-of-defender candidates and clearance detection.
