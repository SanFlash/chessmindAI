# Phase 15 — Personalized Opening Improvement Intelligence

## Purpose

Phase 15 turns completed Stockfish opening reviews into a local, longitudinal training record. The report is scoped to the selected player profile so importing or reviewing another player's PGN corpus does not mix their review metrics into the current profile.

## What is persisted

Each completed opening-line review stores:
- selected player profile name;
- exact move-order line identifier, label, color and SAN sequence;
- completion timestamp and analysis depth;
- per-ply recorded move, engine principal-variation first move, pre/post evaluation, approximate grade and centipawn loss.

The most recent 100 completed opening reviews are retained in browser-local storage. No review history is uploaded.

## Dashboard metrics

- Total completed opening reviews for the selected player.
- Number of distinct exact move-order lines reviewed.
- Rated plies and average centipawn loss.
- Counts by move grade.
- Per-line average loss and review count.
- Trend for a line when at least two completed reviews exist: latest review average versus the immediately previous review average. A difference of more than 10 cp is labeled improving or higher loss; otherwise stable.
- Up to five highest-loss repeated decisions grouped by exact line, ply and side.
- Evidence-based recommendations for a small baseline, a high-loss line, repeated weak decisions or declining latest review results.

## Interpretation and safeguards

- Only completed Stockfish opening reviews contribute. Recall quiz answers and PGN game outcomes are not treated as engine-quality evidence.
- A lower centipawn-loss average indicates a smaller evaluation drop under the recorded analysis conditions; it does not directly measure Elo improvement.
- Trend comparisons are descriptive and can move with engine depth, hardware, search variation and small samples.
- A "repeated weak decision" means the same move-order line and ply was reviewed more than once and the grouped average loss exceeded 20 cp. It is not a psychological diagnosis.
- The selected player's name is used as the local profile key. If PGN player names differ by spelling or alias, their records remain separate.
- The history is capped at 100 records to keep local storage bounded.
- Custom-start PGN lines are not supported by the current opening review workflow; reviewed lines replay from the standard initial position.

## Verification

Unit tests cover aggregation, grade counts, per-line trend direction, repeated weak-decision detection, player isolation and empty-state behavior. CI checks type safety, unit tests, production build and packaged Stockfish assets. Manual interaction testing in a loaded Chromium extension remains outstanding.
