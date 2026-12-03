# ♟️ CHESSMIND AI

> A chess-intelligence workstation for analysis, training, study, and post-game review.

<p align="center">
  <strong>Engine-backed analysis · Evidence-based opponent insights · Variation exploration</strong>
</p>

<p align="center">
  <img alt="Status" src="https://img.shields.io/badge/status-engine--enabled-success">
  <img alt="Platform" src="https://img.shields.io/badge/platform-Chromium%20MV3-blue">
  <img alt="License" src="https://img.shields.io/badge/license-TBD-lightgrey">
</p>

## Project status

The repository now includes a Chromium MV3 extension with a React/TypeScript popup and side panel, chess.js legal-move board, FEN/PGN import and export, local persistence, and a Stockfish.js 19.0.1 lite single-threaded WASM integration. The build copies the pinned engine loader and matching WASM binary into the extension bundle. The dashboard can request depth-limited MultiPV analysis and display engine scores and legal SAN principal variations. Phase 3 adds a full-game review workflow with position-by-position Stockfish evaluation, approximate move-quality grading, progress reporting and verified board-event tags. Phase 4 adds board-pattern candidates for forks, pins, skewers, discovered attacks and loose pieces. Phase 6 adds local PGN-based descriptive player profiles. Phase 7 adds exact-position historical response frequencies from supplied PGNs. Phase 8 adds leave-one-game-out offline validation with coverage, top-1/top-3 hit rate, log loss and multiclass Brier score; results are corpus-specific and not a future-performance guarantee. Phase 9 adds local training history, side-specific performance summaries, phase-based evidence and replayable positions from completed game reviews. Phase 10 adds an adaptive puzzle loop sourced from reviewed positions, local solved/attempt counters and daily solve streaks. Phase 11 preserves up to five legal SAN plies from reviewed Stockfish principal variations and turns them into short multi-move drills with automatic opponent replies. Phase 12 adds PGN-derived move-order repertoire summaries and fifth-move opening recall drills, with explicit sample-size and classification limits. Phase 13 turns repeated-prefix prompts into interactive SAN recall practice with locally persisted accuracy, per-drill results and consecutive-correct streaks. Phase 14 adds on-demand Stockfish review of recorded opening lines, with per-move engine principal-variation moves, evaluation-loss grades and cancellation. Phase 15 adds player-scoped local opening review history, per-line trends, repeated weak-decision detection and evidence-based practice recommendations. Phase 16 adds a personalized spaced-repetition queue for reviewed positions, with due/upcoming scheduling and locally saved recall progress. Phase 17 adds bilingual (English/Hindi) explanations for selected Stockfish principal variations using legal board facts and transparent search metadata. Phase 18 extends tactical scanning with double checks, overloaded defenders, removal-of-defender candidates and clearance patterns, with explicit geometric/attack-map confidence labels. Phase 19 adds local endgame material classification, passed-pawn and promotion-distance heuristics, and basic king-opposition geometry. Phase 20 adds on-demand Lichess Syzygy tablebase probes for supported positions (up to seven pieces), provider-ranked legal moves, WDL category normalization and DTZ metadata, with explicit coverage and castling-rights limits. Phase 21 adds local strategic descriptors for pawn structure, weak-square and outpost candidates, open/semi-open files, rook placement, king shelter and board control, with transparent indicator semantics and explicit non-engine caveats. Phase 22 adds deeper positional diagnostics for bishop-pair retention, bad-bishop candidates, central space, advanced central pawns, defended-piece coordination and king-file exposure. Phase 23 adds legal pawn-break and rook-invasion candidates, unsupported pawn targets, minor-piece development review, wing-activity indicators, and bilingual strategic study prompts. Phase 24 adds bounded Stockfish comparison of up to five legal strategic candidates against a separately searched root position, with mover-perspective centipawn deltas and explicit mate-score handling. Phase 25 adds explicit local saving of validated decisions, category-level history, bounded retention and evidence-thresholded strategic study recommendations.

## Phase 28 — Browser automation and regression testing

The release pipeline now includes a Chromium-based end-to-end smoke suite for the unpacked Manifest V3 extension. It launches the built extension in an isolated persistent browser context, verifies the service worker and both extension entry points, checks that the interactive chessboard renders all 64 squares, and plays a legal opening move in each surface. This is a browser smoke/regression layer; it does not replace broad manual usability testing or validate every analysis workflow.

## Phase 29 — Advanced chess workflow validation

The CI browser suite now exercises end-to-end study recovery after reload, PGN import, FEN import, and a real local Stockfish WASM analysis request. The workflow produces a JSON test summary and a full-page screenshot as downloadable CI evidence. These checks validate core happy paths; they do not imply exhaustive chess-rule, engine-strength, or every-position correctness certification.

## Accelerated roadmap batch — Phases 33–37

The adaptive coach now combines completed game-review history into a multi-game training dashboard. It compares recent rated centipawn-loss averages with the preceding review window, calculates descriptive mistake/inaccuracy/blunder rates, and flags opening/middlegame/endgame move-number bands where critical decisions recur across separate games. It recommends a focused session length and links these insights to the existing replay exercises, spaced-repetition queue, opening repertoire/practice, tactical scanning, endgame heuristics and Syzygy tablebase probe. Phase 33–37 scope is consolidated into this integrated batch rather than five separate delivery cycles.

Limitations: phase bands are move-number proxies, not automatic board-state phase classification; trend comparisons require rated samples in both windows; the quality and grade metrics are engine-depth-dependent heuristics, not FIDE accuracy or Elo. Opening and endgame practice reuse the existing modules and data rather than claiming new independent engine capabilities.

## Phase 32 — Game review intelligence dashboard

Full-game review now produces an aggregate report alongside per-move grades. The dashboard summarizes rated moves, average centipawn loss, a clearly labelled heuristic quality score, critical moments, and separate White/Black performance. It also identifies the three largest centipawn-loss moments to focus post-game study. The quality score is an explicitly documented heuristic derived from average centipawn loss; it is not an official FIDE accuracy metric, Elo estimate, or engine vendor accuracy percentage. Tests cover aggregation, side comparison, critical-moment counts, top-loss ordering, and games with no rated positions.

## Phase 31 — Stockfish lifecycle reliability

The Stockfish worker factory is injectable, allowing deterministic lifecycle tests without launching the real WASM engine. UCI handshake waiters are now registered before their commands are sent, eliminating a response-order race during initialization and readiness checks. New unit tests cover the UCI handshake, telemetry delivery, best-move completion, sequential analysis reuse, and worker termination on disposal. These tests complement the browser-level engine workflow and do not replace real-browser validation.

## Phase 30 — Engine performance and telemetry hardening

The Stockfish analysis panel now surfaces live search telemetry from UCI output: searched nodes, nodes per second, and elapsed engine time. The UCI parser rejects malformed or non-finite numeric fields rather than allowing `NaN` or infinity to contaminate diagnostics. Unit tests cover valid telemetry, malformed values, principal-variation metadata, and best-move parsing. Browser workflow regression captures analysis duration and telemetry in its JSON evidence artifact. Performance values are environment-dependent and are diagnostic measurements, not fixed engine-speed guarantees.

## Product vision

CHESSMIND AI combines conventional chess-engine analysis with transparent, evidence-based analysis of observable playing patterns. It is designed to help players study positions, explore variations, review completed games, and understand strategic decisions.

### Product principles

- **Chess correctness first:** legal moves and engine output are the source of truth for calculations.
- **Evidence over invented psychology:** behavioral observations require data, sample size, confidence and supporting examples.
- **Predictions are not engine evaluations:** engine-best moves, population tendencies and player-specific estimates are displayed as distinct measures.
- **Local-first:** core board and engine analysis should work without a cloud account.
- **Fair play by design:** no hidden advice or move automation in active rated games.
- **Privacy by default:** collect and retain only the data needed for an explicitly enabled feature.

## Fair-play policy

Supported workflows are analysis, study, training and post-game review. The extension must detect restricted live-game environments and disable prohibited real-time assistance. It must never make moves, click controls, or otherwise play on behalf of a user. Platform integrations must respect applicable platform terms and must not depend on unauthorized scraping or credential collection.

## Planned feature areas

| Area | Scope | Status |
|---|---|---|
| Board and rules | Legal moves, castling, en passant, queen promotion, FEN and PGN | Initial implementation |
| Engine | Stockfish.js 19 lite single-threaded WASM, UCI worker and depth/MultiPV controls | Initial integration |
| Position analysis | Candidate moves, evaluation and tactical motif candidates | Phase 4 implemented |
| Variation explorer | Legal SAN branches, engine-ranked lines and first-move study branching | Phase 5 implemented |
| Opponent intelligence | Local PGN profiles, exact-position response frequencies and leakage-free offline backtesting | Phase 6–8 implemented |
| Move prediction | Calibrated estimates with explicit uncertainty | Planned |
| Opening repertoire | Exact PGN move-order summaries and repeated-prefix recall drills | Phase 12 implemented |
| Opening practice | SAN recall checking, accepted observed continuations, local accuracy and streak tracking | Phase 13 implemented |
| Opening preparation | Stockfish evaluation before/after recorded moves, top-move comparison and approximate loss grades | Phase 14 implemented |
| Opening improvement | Persistent player-scoped review history, per-line trends, repeated weak decisions and recommendations | Phase 15 implemented |
| Endgame intelligence | Material buckets, passed-pawn candidates, promotion distance and king-opposition geometry | Phase 19 implemented (heuristic) |
| Tablebases | On-demand Lichess Syzygy probes, legal move validation, WDL categories and DTZ | Phase 20 implemented (provider-backed; up to 7 pieces) |
| Review analytics | Position-by-position Stockfish review, approximate move grading and board-event tags | Phase 3 implemented |
| Training intelligence | Local review history, side-specific summaries, evidence-based recommendations and replay exercises | Phase 9 implemented |
| Personalized training | Due/upcoming revision queue, spaced-repetition intervals and local recall tracking | Phase 16 implemented |
| Chess explanations | Bilingual explanations of legal Stockfish lines using verified board facts | Phase 17 implemented |
| Advanced tactical patterns | Double checks, overloaded defenders, removal-of-defender and clearance candidates | Phase 18 implemented |
| Chess coach | Adaptive replay puzzles, PV-first-move validation, local progress and streak counters | Phase 10 implemented |
| Explanation service | Structured, engine-grounded explanations in English and Hindi | Phase 17 implemented |
| Strategic planning | Pawn-break candidates, weak-pawn targets, rook invasion routes, piece activity and bilingual study prompts | Phase 23 implemented (heuristic) |
| Strategic candidate validation | Bounded Stockfish comparison of legal strategic candidates against root evaluation | Phase 24 implemented (engine-backed; search-depth limited) |
| Personalized strategic learning | Explicit local decision history, category summaries and repeated adverse-shift study prompts | Phase 25 implemented (bounded-depth evidence; local-only) |
| Adaptive strategic training | Legal closed-set replay exercises from saved candidate comparisons, answer feedback and local progress tracking | Phase 26 implemented (saved candidate set only; local-only) |

## Phase 3 — Full-game engine review

CHESSMIND AI can review an imported or played game position by position using the local Stockfish engine.

- Evaluates the initial position and each resulting position with Stockfish.
- Compares evaluations from the moving side's perspective.
- Assigns approximate **best / good / inaccuracy / mistake / blunder** grades using centipawn-loss thresholds.
- Records verifiable board events: captures, checks, promotions and checkmate.
- Shows per-move centipawn loss, progress and a review summary.
- Cancels an in-progress review if the board position changes.

Move-grade thresholds are documented heuristics, not official FIDE classifications. Engine depth is capped at 12 for full-game review to keep the workflow practical in a browser extension. A long game can take several minutes because each ply requires an engine evaluation.

See [Game Review Architecture](docs/GAME_REVIEW.md) for scoring details and limitations. Completed reviews now feed the local [Training Intelligence](docs/TRAINING_INTELLIGENCE.md) workflow: choose a side, inspect recurring high-loss phases and load the highest-loss positions to practice before revealing the engine's first principal-variation move. The [Intelligent Chess Coach](docs/CHESS_COACH.md) adds adaptive practice, while [Multi-move Coaching](docs/MULTI_MOVE_COACH.md) extends reviewed PVs into short continuation drills with automatic opponent replies. The [Opening Intelligence](docs/OPENING_INTELLIGENCE.md) module summarizes recorded move orders and creates recall prompts from repeated PGN prefixes. [Opening Practice](docs/OPENING_PRACTICE.md) adds SAN answer checking and local progress tracking without treating observed moves as engine recommendations. [Engine-Verified Opening Preparation](docs/OPENING_PREPARATION.md) compares recorded repertoire moves with Stockfish at a bounded depth. [Personalized Opening Improvement](docs/OPENING_PERFORMANCE.md) aggregates saved engine reviews into a local progress dashboard. [Personalized Training](docs/PERSONALIZED_TRAINING.md) schedules reviewed positions for spaced revision. [Chess Explanations](docs/CHESS_EXPLANATIONS.md) explains selected engine lines with explicit evidence and limitations. [Advanced Tactical Analysis](docs/ADVANCED_TACTICAL_ANALYSIS.md) documents candidate rules, confidence semantics and known blind spots. [Endgame Intelligence](docs/ENDGAME_INTELLIGENCE.md) documents the material heuristics and limitations. [Syzygy Tablebase Integration](docs/SYZYGY_TABLEBASE.md) documents the provider adapter, supported positions and result semantics.

## Phase 4 — Tactical intelligence

The tactical panel scans the current position for geometric/attack-map candidates:

- **Fork candidates:** a piece attacks multiple valuable enemy targets.
- **Pins:** a friendly blocker lies between its king and an enemy compatible slider.
- **Skewer candidates:** a slider attacks a valuable piece with the enemy king behind it.
- **Discovered attacks:** a friendly slider attacks a valuable target after the last move, where that attack was absent in the prior position.
- **Loose pieces:** a non-pawn, non-king piece is attacked and has no friendly defenders in the current attack map.

These are tactical candidates, not engine-confirmed forced wins. Attack maps do not fully account for pins, exchanges, move order or tactical refutations. The panel explains the evidence and deliberately avoids claiming that a candidate is decisive. Discovered-attack detection requires a previous position, so it is unavailable after importing only a bare FEN.

See [Tactical Analysis Architecture](docs/TACTICAL_ANALYSIS.md) for detection rules and limitations.

## Phase 6 — Opponent intelligence

Import a PGN export or paste multiple games to build local player profiles. The dashboard reports game results, White/Black splits, score rate, average game length, opening labels/ECO, first SAN moves by color and available date range. Invalid games are isolated and counted rather than discarding the whole corpus. Profiles are descriptive only; the sample-size label is not a calibrated prediction or confidence interval.

The raw corpus is stored locally in Chrome storage (or localStorage in browser development). Use **Clear local data** to remove it. See [Opponent Intelligence Architecture](docs/OPPONENT_INTELLIGENCE.md) for parsing rules, denominators and known limitations.

## Architecture

```mermaid
flowchart TD
  UI[React + TypeScript UI] --> EXT[MV3 Extension Runtime]
  EXT --> BOARD[chess.js Rules and Position State]
  EXT --> UCI[UCI Worker]
  UCI --> SF[Stockfish WASM]
  EXT --> INTEL[Intelligence Modules]
  INTEL --> FEATURES[Behavioral Feature Extraction]
  INTEL --> PRED[Prediction and Calibration]
  INTEL --> EXPLAIN[Explanation Service]
  EXT --> LOCAL[IndexedDB Local Persistence]
  EXPLAIN --> API[Optional FastAPI Service]
  API --> DB[(PostgreSQL / SQLite)]
  API --> LLM[Optional LLM Adapter]
```

### Technology direction

- Extension UI: React, TypeScript, Vite, Tailwind CSS and Framer Motion.
- Browser integration: Chromium Manifest V3, service worker, content scripts and Side Panel API.
- Chess rules: chess.js.
- Engine: Stockfish.js 19.0.1 lite single-threaded WebAssembly through a dedicated worker and UCI adapter.
- Backend: Python, FastAPI, Pydantic and SQLAlchemy.
- Persistence: IndexedDB for browser-local records; SQLite for local backend use; PostgreSQL for optional hosted deployments.
- Testing: Vitest or an equivalent TypeScript test runner, Pytest and Playwright.
- CI: GitHub Actions.

## Repository layout

```text
chessmindAI/
├── extension/
│   ├── public/
│   └── src/
│       ├── background/
│       ├── content/
│       ├── dashboard/
│       ├── popup/
│       ├── sidepanel/
│       ├── workers/
│       ├── components/
│       ├── hooks/
│       ├── services/
│       ├── stores/
│       ├── styles/
│       └── utils/
│
├── engine/
│   ├── stockfish/
│   ├── uci/
│   ├── evaluation/
│   ├── prediction/
│   ├── tactical/
│   ├── variations/
│   └── tablebases/
│
├── intelligence/
│   ├── psychology/
│   ├── behavior/
│   ├── opponent_model/
│   ├── strategy/
│   ├── explanation/
│   └── feature_extraction/
│
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── database/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── security/
│   │   └── services/
│   └── tests/
│
├── shared/
│   ├── constants/
│   ├── schemas/
│   └── types/
│
├── docs/
│   ├── architecture/
│   ├── demonstrations/
│   └── screenshots/
│
├── scripts/
├── tests/
├── .github/workflows/
├── .env.example
├── .gitignore
├── CONTRIBUTING.md
├── DEVELOPMENT.md
├── LICENSE
└── README.md
```

## Development phases

1. **Foundation — completed:** MV3 setup, board/rules layer, local position state and extension packaging.
2. **Engine integration — completed:** local Stockfish WASM worker, UCI lifecycle, MultiPV and White-perspective evaluation.
3. **Full-game review — implemented:** position-by-position engine analysis, approximate move grades, progress and verified board-event tags.
4. **Tactical intelligence — implemented:** board-pattern candidates for forks, pins, skewers, discovered attacks and loose pieces.
5. **Variation explorer — implemented:** legality-checked SAN principal variations and first-move study branching.
6. **Opponent intelligence — implemented:** import user-supplied multi-game PGN corpora, build descriptive profiles and retain sample-size caveats.
7. **Prediction and counterplay — planned:** calibrated probability models, candidate response ranking and legal response trees.
8. **Release hardening — planned:** accessibility, performance, end-to-end testing, fair-play checks, privacy/security review and packaging.

## Local setup

### Prerequisites

- Node.js 20 or newer and npm.
- Google Chrome, Microsoft Edge or Brave.
- Git.

### Install and build

```bash
git clone https://github.com/SanFlash/chessmindAI.git
cd chessmindAI
npm install
npm test
npm run build
```

The build lifecycle copies the pinned Stockfish 19 lite single-threaded worker, matching WASM file, and upstream GPL notice from `node_modules/stockfish` into `extension/public/engine`.

### Load the unpacked extension

1. Open `chrome://extensions` (or the equivalent in Edge/Brave).
2. Enable **Developer mode**.
3. Select **Load unpacked** and choose `dist/`.
4. Open the CHESSMIND AI popup and launch its full analysis side panel.
5. Select **Analyze position** to run local Stockfish analysis.

The selected single-threaded lite build does not require cross-origin isolation headers. The larger full engine is intentionally not bundled in this early build. See [ENGINE_INTEGRATION.md](docs/ENGINE_INTEGRATION.md) for worker/UCI details and [THIRD_PARTY_NOTICES.md](docs/THIRD_PARTY_NOTICES.md) for licensing information.

For UI development, run `npm run dev`. Chrome extension APIs are only available when loaded as an extension; the development runtime uses the same IndexedDB-backed persistence adapter as the extension, with localStorage retained only as a compatibility fallback.

## Configuration and secrets

Never commit API keys, tokens, credentials, private game exports, or production database URLs. Copy `.env.example` to a local environment file when backend development begins. Browser-local analysis must not require an LLM key.

## Testing strategy

- Unit: move legality, FEN/PGN parsing, UCI parsing, evaluation conversion, probability calibration and behavioral feature extraction.
- Integration: Stockfish worker lifecycle, extension messaging, local persistence and backend API contracts.
- End-to-end: unpacked extension loading, FEN/PGN import, analysis, variation navigation, export and restricted-mode behavior.
- Regression: fixed positions and PGNs with expected legal move sets and engine-output parsing fixtures.

A passing test suite is required before a feature is marked complete. Do not publish fabricated screenshots, animations, or demo recordings as evidence of working functionality.

## Privacy and security

- Request only the browser permissions required by implemented features.
- Do not collect platform passwords or session cookies.
- Validate and bound FEN/PGN inputs.
- Treat imported PGNs and page content as untrusted input.
- Keep game history local unless the user explicitly enables synchronization.
- Never claim access to opponent history that the user has not provided or that is not legitimately accessible.
- Clearly label unavailable data and uncertainty.

## Contribution

See [CONTRIBUTING.md](CONTRIBUTING.md) and [DEVELOPMENT.md](DEVELOPMENT.md). Keep modules small, typed, testable and independently understandable. Every prediction feature must include its data source, calibration method, sample size and confidence semantics.

## License

No license has been selected yet. Until a license is added and reviewed, all rights are reserved by the repository owner by default.


## Phase 25 — Personalized strategic learning

After a completed Phase 24 comparison, explicitly save its rows to build a local strategic decision history. The dashboard tracks pawn-break, rook-invasion and minor-piece-development comparisons, including favorable/stable/adverse counts and average mover-perspective centipawn deltas where scores are numeric. It recommends focused replay only after at least two adverse comparisons in a category and otherwise asks for a broader sample. The latest 500 records are retained locally; no cloud account or external service is used.

An adverse shift is not proof of a mistake or a recurring weakness. Comparisons use separate bounded-depth searches and remain subject to search noise, horizon effects, candidate selection bias and opponent replies. Mate and unavailable scores are excluded from numeric averages. See [Strategic Learning & Decision History](docs/STRATEGIC_LEARNING.md).


## Phase 26 — Strategic pattern recognition & adaptive training

Phase 26 groups saved decision records by exact root FEN and search depth, then creates a replay exercise only when at least two distinct candidates have legal moves and numeric mover-perspective centipawn deltas. Candidate labels are shown without verdicts; the answer is the highest-scoring option within that saved set. Attempts, correct answers, per-exercise streaks and accuracy are persisted locally. A replay position can be loaded onto the board for further analysis.

This is not a full legal-move puzzle: candidates are limited to those previously saved. The selected answer is not asserted to be best among all legal moves. The underlying comparisons remain bounded-depth engine estimates. See [Strategic Pattern Recognition & Adaptive Training](docs/STRATEGIC_TRAINING.md).


## Accelerated release batch — Phases 38–42

- **Phase 38 — Game commentary:** deterministic post-game commentary translates recorded move grades, centipawn loss and explicit move tags into review notes. It reports evidence and avoids inventing player intent or Stockfish reasoning.
- **Phase 39 — Performance analytics:** aggregates saved game reviews, grade counts, centipawn-loss averages, critical-move counts and recent-versus-previous game windows. Trends are withheld when the comparison sample is insufficient.
- **Phase 40 — User profile portability:** versioned profile backup schema exports and restores an allowlisted set of local application data keys. Import validation rejects unknown schemas and versions and drops non-allowlisted keys. This is local backup/restore, **not cloud sync**; no authenticated sync backend is configured in this repository.
- **Phase 41 — Dashboard refinement:** the training dashboard now includes multi-game performance trend indicators, while post-game review surfaces concise commentary for the largest critical moments.
- **Phase 42 — Release readiness:** CI runs a release audit alongside type checks, unit tests, production build, extension packaging checks and browser regressions.

Limitations: commentary is deterministic and based only on stored review evidence; trend comparisons are descriptive and sample-size dependent. Phase 40 introduced local backup/restore. Later production hardening adds optional browser-native synchronization for small preferences only; there is no CHESSMIND-managed account, cloud database or game-history sync. The release audit checks project metadata and documentation but is not a security certification or substitute for store-policy review.


## Local database, offline operation and browser-native sync

See [Local Data Architecture](docs/LOCAL_DATA_ARCHITECTURE.md) for the database schema, migration sequence, backup semantics and sync conflict policy.

CHESSMIND AI is local-first and does not require a hosted database, paid plan, API key, account service or separately configured backend.

- **Primary database:** IndexedDB (`chessmind-local`, object store `records`) stores analysis, imported opponent PGNs, training reviews, coach progress, opening practice, strategic decisions and user preferences.
- **Legacy migration:** on first database access, the app copies existing allowlisted records from the previous `chrome.storage.local` or `localStorage` implementation into IndexedDB. Existing IndexedDB values win; legacy data is not deleted. Migration writes a version marker only after the IndexedDB transaction completes.
- **Fallback:** if IndexedDB is unavailable, the persistence adapter falls back to `chrome.storage.local` or `localStorage` as appropriate.
- **Persistence protection:** the app requests browser persistent-storage protection when supported. The browser may deny the request; users should still export backups regularly.
- **Browser sync:** an explicit opt-in syncs only the small preferences object (analysis depth, variation count and explanation language) through the browser's built-in `chrome.storage.sync`. It does not sync PGNs, games, analysis history or training records. Browser sync is limited to approximately 100 KiB total and 8 KiB per item, and depends on the user's browser account sync being enabled. If unavailable, use JSON backup/restore to move data.
- **Offline:** local board work, saved data, coaching, review and Stockfish analysis do not require a CHESSMIND hosted service. Syzygy tablebase probing is an optional network lookup and is unavailable offline.

The CI pipeline validates the installable Manifest V3 extension in Chromium, and separately runs the popup and side-panel web runtime in both Chromium and Firefox. The Firefox job validates the React application and IndexedDB migration path; it does **not** claim that the Chromium-specific extension APIs (including the side panel API) are packaged as a Firefox add-on.

A successful CI run creates `chessmind-ai-extension.zip` from the production `dist/` directory and uploads it alongside the unpacked build. Download the ZIP from the workflow's `chessmind-ai-extension` artifact, extract it, and load the extracted folder as an unpacked extension in a Chromium-based browser.

Profile backup and restore are available in the app's Profile Backup panel. Backups contain only allowlisted local application keys, including preferences, are versioned JSON files, and are never sent to a server. Restoring overwrites matching local data sections after an explicit confirmation. Export a fresh backup before restoring older data.
