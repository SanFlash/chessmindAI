import { copyFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";

const require = createRequire(import.meta.url);
const packageJsonPath = require.resolve("stockfish/package.json");
const packageRoot = dirname(packageJsonPath);
const engineSource = resolve(packageRoot, "bin");
const target = resolve(process.cwd(), "extension/public/engine");

await mkdir(target, { recursive: true });
await copyFile(resolve(engineSource, "stockfish-19-lite-single.js"), resolve(target, "stockfish-19-lite-single.js"));
await copyFile(resolve(engineSource, "stockfish-19-lite-single.wasm"), resolve(target, "stockfish-19-lite-single.wasm"));
await copyFile(resolve(packageRoot, "Copying.txt"), resolve(target, "Copying.txt"));
console.log("Stockfish 19.0.1 lite single-threaded WASM, worker and GPL notice copied into extension/public/engine.");
