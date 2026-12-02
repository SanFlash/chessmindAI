# Stockfish 19 browser integration

## Selected build

CHESSMIND AI pins `stockfish@19.0.1` and packages the **lite, single-threaded WebAssembly** build. The engine loader and matching WASM binary are copied into `extension/public/engine/` before Vite starts or builds.

Why this build:
- Roughly 1.7 MB for the loader and WASM pair.
- No `SharedArrayBuffer` or cross-origin isolation requirement.
- Suitable for a self-contained Chromium extension.
- Runs in a dedicated worker so search does not block the React UI.

The full-network build is much larger and multithreaded builds need cross-origin isolation headers. The initial extension therefore favors a quick, reliable install over maximum engine strength.

## Runtime protocol

The UI talks to the engine through `StockfishEngine`. The service owns the worker lifecycle and UCI handshake:

1. Start the worker from the extension's packaged engine URL.
2. Send `uci` and wait for `uciok`.
3. Send `isready` and wait for `readyok`.
4. Set `MultiPV`, send the requested FEN, and start a depth-limited search.
5. Stream `info` lines into the candidate-line panel.
6. Resolve the active request when `bestmove` arrives.
7. Stop an active search before starting another search and discard stale UI results after a position change.

## UCI fields consumed

- `depth`, `seldepth`, `multipv`
- `score cp` and `score mate`
- `nodes`, `nps`, `time`
- `pv` and `bestmove`

PV UCI moves are replayed against a cloned chess.js position to render SAN. Invalid or truncated PV moves stop the displayed line rather than being invented.

## Evaluation semantics

UCI scores are relative to the engine's root side-to-move perspective. The UI normalizes scores to White's perspective using the root FEN. Mate scores remain mate scores and are never converted to centipawns. The candidate list is engine analysis, not a prediction of human behavior.

## Local build

```bash
npm install
npm run typecheck
npm test
npm run build
```

The prebuild/predev script copies:
- `stockfish-19-lite-single.js`
- `stockfish-19-lite-single.wasm`
- `Copying.txt`

into `extension/public/engine/`. Vite then includes those files in `dist/engine/`.

## Troubleshooting

### Engine worker fails to start
- Confirm `npm install` completed.
- Confirm the prebuild script ran and `dist/engine/` contains both the JavaScript loader and WASM file.
- Load the `dist/` folder as an unpacked extension; do not load `extension/` directly.
- Check the extension error console for worker/CSP errors.

### WASM compilation is blocked
The MV3 extension policy must allow WebAssembly compilation with `wasm-unsafe-eval`. Keep the worker and WASM files packaged locally; do not load executable engine code from a remote CDN.

### Search is slow
The lite network and single-threaded build are intentionally selected for startup and compatibility. Reduce search depth or MultiPV count on lower-powered devices.

## Upstream and license

Stockfish.js 19.0.1 is distributed under GPL-3.0. Review [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) before redistributing a built extension. Preserve the upstream copyright and license notices and provide the corresponding source as required by the applicable GPL terms.
