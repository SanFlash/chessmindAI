# Fair-Play Policy

CHESSMIND AI is intended for analysis, study, training and post-game review.

## Allowed product workflows

- Standalone analysis of a position.
- Study of user-provided FEN and PGN.
- Review of completed games.
- Repertoire and performance analysis using legitimately available data.

## Prohibited behavior

- Hidden move recommendations during active rated games.
- Automated moves, clicks or play on behalf of a user.
- Circumventing platform restrictions or anti-cheat measures.
- Unauthorized access to account data, credentials or private game history.

## Runtime expectations

- Clearly display the current operating mode.
- Detect restricted live-game contexts on supported sites.
- Disable prohibited real-time assistance.
- Fail closed when the mode cannot be determined confidently.
- Keep standalone study and imported-game analysis separate from live gameplay.

This policy is a product requirement and must be enforced in code and covered by automated tests.
