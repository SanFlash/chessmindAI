# Contributing to CHESSMIND AI

## Ground rules

1. Do not mark a feature complete without implementation and tests.
2. Keep engine facts separate from generated explanations and behavioral estimates.
3. Do not present uncalibrated scores as human probabilities.
4. Attach evidence, sample size and confidence to opponent-behavior observations.
5. Preserve fair-play restrictions for live rated games.
6. Avoid unauthorized platform scraping and never request account credentials.
7. Keep local analysis functional without a cloud service.

## Pull request checklist

- [ ] Scope is small and clearly described.
- [ ] Types and input validation are included.
- [ ] Unit tests cover normal, edge and invalid inputs.
- [ ] Integration or end-to-end tests are added when appropriate.
- [ ] No secrets, credentials, or private game data are committed.
- [ ] Documentation reflects actual behavior.
- [ ] Fair-play and privacy behavior has not regressed.

## Commit conventions

Prefer descriptive messages such as:

- `feat(extension): add side panel shell`
- `feat(engine): parse UCI info lines`
- `fix(board): reject illegal en passant move`
- `test(prediction): cover probability calibration`
- `docs(privacy): clarify local data retention`
