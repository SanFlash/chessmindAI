# Architecture Decision Records

## ADR-001: Local-first chess analysis

**Decision:** Core chess rules and engine analysis run locally in the browser.

**Reason:** Analysis should remain available without a cloud account and minimize transmission of game data.

## ADR-002: Separate engine truth from behavioral prediction

**Decision:** Store and render engine evaluations, population-level response frequencies and personalized predictions as distinct data products.

**Reason:** An engine's preferred move is not evidence of the move a human will choose. Probability estimates require empirical calibration.

## ADR-003: Fail-closed fair-play restrictions

**Decision:** Restricted live-game detection disables real-time recommendations whenever a supported integration cannot confidently establish an allowed analysis context.

**Reason:** Fair-play policy must be enforced by runtime behavior and tested, not left to user interpretation.

## ADR-004: Evidence-backed opponent profiles

**Decision:** Profile metrics require source games, feature definitions, sample counts and uncertainty indicators.

**Reason:** Small samples do not justify strong psychological claims. The product describes observable move patterns, not private mental states.

## ADR-005: No fabricated application demonstrations

**Decision:** Screenshots, GIFs and videos are added only after they are captured from the functioning application.

**Reason:** Documentation must be verifiable.
