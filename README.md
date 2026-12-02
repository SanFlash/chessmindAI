# ♟️ CHESSMIND AI

> A chess-intelligence workstation for analysis, training, study, and post-game review.

<p align="center">
  <strong>Engine-backed analysis · Evidence-based opponent insights · Variation exploration</strong>
</p>

<p align="center">
  <img alt="Status" src="https://img.shields.io/badge/status-foundation-blueviolet">
  <img alt="Platform" src="https://img.shields.io/badge/platform-Chromium%20MV3-blue">
  <img alt="License" src="https://img.shields.io/badge/license-TBD-lightgrey">
</p>

## Project status

The repository now includes a Chromium MV3 extension with a React/TypeScript popup and side panel, chess.js legal-move board, FEN/PGN import and export, local persistence, and a Stockfish.js 19.0.1 lite single-threaded WASM integration. The build copies the pinned engine loader and matching WASM binary into the extension bundle. The dashboard can request depth-limited MultiPV analysis and display engine scores and legal SAN principal variations. This is an early engine-enabled build; opponent prediction, behavioral profiling, platform integrations and endgame/tablebase features remain unimplemented.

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
| Position analysis | Candidate moves, evaluation and tactical signals | Planned |
| Variation explorer | Legal branches and counter-analysis | Planned |
| Opponent intelligence | Observable tendencies with evidence and confidence | Planned |
| Move prediction | Calibrated estimates with explicit uncertainty | Planned |
| Opening/endgame | Opening classification and tablebase integration where available | Planned |
| Review analytics | Move quality, performance and historical logs | Planned |
| Explanation service | Structured, engine-grounded explanations in English and Hindi | Planned |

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

1. **Foundation:** MV3 setup, board/rules layer, local position state and Stockfish worker.
2. **Chess intelligence:** Multi-PV, evaluation normalization, tactical indicators and variation navigation.
3. **Opponent intelligence:** game-data ingestion, observable feature extraction, sample-size handling and profile evidence.
4. **Prediction and counterplay:** calibrated probability models, candidate response ranking and legal response trees.
5. **Analytics:** move-quality review, opening/endgame summaries and persistent analysis history.
6. **Product experience:** polished dashboard, accessibility, keyboard shortcuts and performance.
7. **Release hardening:** automated testing, fair-play checks, privacy/security review and packaging.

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

The build lifecycle copies the pinned Stockfish 19 lite single-threaded worker and its matching WASM file from `node_modules/stockfish/bin` into `extension/public/engine`.

### Load the unpacked extension

1. Open `chrome://extensions` (or the equivalent in Edge/Brave).
2. Enable **Developer mode**.
3. Select **Load unpacked** and choose `dist/`.
4. Open the CHESSMIND AI popup and launch its full analysis side panel.
5. Select **Analyze position** to run local Stockfish analysis.

The selected single-threaded lite build does not require cross-origin isolation headers. The larger full engine is intentionally not bundled in this early build.

For UI development, run `npm run dev`. Chrome extension APIs are only available when loaded as an extension; the development fallback uses localStorage for basic position persistence.

### Prerequisites planned

- Node.js LTS and npm.
- Python 3.11 or a project-pinned compatible version.
- Google Chrome, Microsoft Edge or Brave for unpacked-extension testing.
- Git.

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
