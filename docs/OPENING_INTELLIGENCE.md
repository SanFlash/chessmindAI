# Phase 12 — Opening repertoire intelligence

## Scope

Phase 12 derives move-order opening profiles from user-supplied PGN games. It supplements PGN header metadata with the exact recorded SAN sequence, without pretending to classify positions against an external opening database.

## Move-order repertoire

For the selected player, the service groups the first four full moves (up to eight plies) by exact SAN sequence and color. It reports:
- recorded sequence and supplied opening label/ECO when available;
- number of games using that exact sequence;
- White/Black split for the selected player;
- win/draw/loss counts and score rate from the player's perspective;
- frequency among that player's games played with the same color.

The UI can replay a recorded line from the standard starting position onto the study board. Custom-start PGNs may not replay from the standard start and are rejected safely by the UI.

## Opening recall drills

A recall drill is created only when at least two supplied games share the same first four full moves and contain the selected player's fifth move. The UI hides or reveals the recorded SAN continuation(s) and displays their observed frequency.

These drills are memory prompts from the supplied corpus. They are not engine recommendations, opening theory verification, or a measure of strategic correctness. No drill is shown for a single observation.

## Data boundaries

- The service does not infer ECO codes or opening names.
- Header labels are passed through from PGN; missing labels remain explicitly unclassified.
- Exact move-order grouping treats transpositions as different sequences.
- Results and frequencies are descriptive of the imported sample and can be biased by incomplete or selected PGNs.
- No remote account access, scraping, or platform integration is involved.

## Validation

Unit tests cover exact sequence grouping, color splits, outcome calculations, fifth-move recall frequencies, single-game suppression, and unknown-player behavior. Manual Chrome testing remains necessary for board replay and layout.
