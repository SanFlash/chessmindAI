# Opponent Intelligence — PGN Corpus Analytics

## Scope

Phase 6 adds local, descriptive player profiles derived exclusively from PGN games explicitly supplied by the user. It does not scrape chess platforms, access accounts, infer psychology, or predict moves.

## Data pipeline

1. User pastes PGN text or imports a .pgn / .txt export.
2. parsePgnCorpus separates multi-game exports and parses each game independently with chess.js.
3. Malformed games are counted as skipped; valid games remain available.
4. buildOpponentReports groups games by player name (case-insensitive) and derives player-level summaries.
5. The UI displays a selected player profile and saves the raw corpus to browser-local storage.

## Current metrics

- Supplied game count and color split.
- Wins, draws, losses, score rate and decisive-game win rate.
- Average game length in plies.
- Opening labels and ECO distribution when PGN headers contain them.
- First SAN move frequencies as White and Black.
- Earliest and latest known PGN dates.
- Sample-size label: fewer than 3 games is insufficient; 3–9 is low; 10–29 is preliminary/moderate; 30 or more is a stronger descriptive sample.

Percentages use the number of supplied games or known-result games as appropriate. Unfinished games (*) are included in game count and opening/first-move frequencies but excluded from win/draw/loss and score-rate denominators.

## Correctness and limitations

- Profiles are descriptive, not predictive. A frequent opening or first move is not a claim about what the player will choose next.
- Results depend on the accuracy of PGN headers and player-name consistency. Different spellings or aliases create separate profiles.
- Opening analysis uses PGN Opening, Variation and ECO headers. It does not independently classify opening positions.
- Confidence labels describe sample size only. They are not calibrated confidence intervals or statistical significance tests.
- The importer currently treats Event-tagged games as separate records in a multi-game export. Single-game PGNs without Event headers are accepted as one record.
- The corpus is stored locally in Chrome storage or localStorage. Clear local data to remove the stored PGN corpus.

## Tests

The test suite covers multi-game parsing, result and color aggregation, opening and first-move tendencies, malformed-game isolation, and empty input.