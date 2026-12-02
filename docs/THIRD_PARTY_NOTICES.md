# Third-party notices

## Stockfish.js 19.0.1

CHESSMIND AI uses the single-threaded lite Stockfish.js 19.0.1 WebAssembly build for local chess analysis.

- Upstream project: https://github.com/nmrugg/stockfish.js
- Release: https://github.com/nmrugg/stockfish.js/releases/tag/v19.0.1
- Package: https://www.npmjs.com/package/stockfish
- License: GNU General Public License, version 3 (GPL-3.0)

The Stockfish engine files are copied from the pinned npm package during the build into `dist/engine/`. The corresponding JavaScript loader and WebAssembly file are distributed together. The upstream project and its license govern those engine files. Review and include all required GPL-3.0 license and corresponding-source materials before distributing a packaged extension.

## chess.js

- Package: https://www.npmjs.com/package/chess.js
- License: BSD-2-Clause

## Other dependencies

React, React DOM, Vite, TypeScript, Vitest and Lucide React are third-party open-source projects. Refer to each installed package's license metadata and preserve applicable notices in release bundles.
