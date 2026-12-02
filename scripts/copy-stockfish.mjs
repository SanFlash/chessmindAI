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
console.log("Stockfish 19 lite single-threaded engine copied to extension/public/engine.");
