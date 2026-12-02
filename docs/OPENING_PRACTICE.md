# Phase 13 — Opening Practice & Progress Tracking

## Purpose

Turn the repeated-prefix recall prompts from Phase 12 into an active practice workflow. The user enters a fifth move in standard algebraic notation (SAN); the application checks it against the fifth moves actually observed in the supplied PGN corpus.

## Scoring rules

- Matching is case-insensitive and ignores leading/trailing whitespace.
- Any move recorded for that exact repeated prefix is accepted. The feature does not select a single preferred move when the source games contain multiple continuations.
- Blank or unmatched answers count as incorrect attempts and reset the current streak.
- Every submitted answer increments the attempt count. Correct answers increment the correct count and current streak.
- Best streak is retained across incorrect answers.
- Global and per-drill attempts/correct counts are persisted locally in Chrome storage, with localStorage as the development fallback.

## Metrics

- **Attempts:** all submitted answers, including blank answers.
- **Recall accuracy:** correct answers divided by all submitted attempts.
- **Current streak:** consecutive correct submissions.
- **Best streak:** highest consecutive-correct count observed.
- **Per-drill record:** attempts and correct answers for each exact move-order prefix.

## Data and privacy

Progress is stored locally under a versioned application key. It is not uploaded or synchronized. Clearing the imported opponent corpus does not silently erase training history; this keeps practice progress independent from the source PGN file. Users can clear extension-local data through the browser's extension storage controls.

## Limitations

- The answer set is derived only from the user's supplied PGNs.
- SAN spelling must be valid in the form recorded by chess.js; this is recall checking, not a free-form chess move parser.
- A move can be accepted because it occurred in the corpus, not because Stockfish considers it best.
- The feature does not evaluate opening theory, calculate move quality, or predict an opponent's future choice.
- Streaks count submitted answers, not unique days or unique positions.

## Verification

Unit tests cover case-insensitive SAN matching, multiple accepted continuations, blank/incorrect answers, per-drill accounting and streak behavior. Browser-level interaction still requires manual verification in a loaded Chromium extension.
