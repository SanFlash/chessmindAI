import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright";

const extensionPath = resolve(process.cwd(), "dist");
const results = [];
const context = await chromium.launchPersistentContext("", {
  headless: false,
  args: [`--disable-extensions-except=${extensionPath}`, `--load-extension=${extensionPath}`, "--no-sandbox", "--disable-dev-shm-usage"]
});

try {
  let worker = context.serviceWorkers()[0];
  if (!worker) worker = await context.waitForEvent("serviceworker", { timeout: 15000 });
  const id = new URL(worker.url()).host;
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto(`chrome-extension://${id}/extension/sidepanel.html`);
  await page.getByRole("grid", { name: "Interactive chessboard" }).waitFor({ state: "visible", timeout: 20000 });

  await page.getByRole("button", { name: /New game/ }).click();
  await page.getByRole("gridcell", { name: "e2 white p" }).click();
  await page.getByRole("gridcell", { name: "e4" }).click();
  await page.waitForTimeout(700);
  await page.reload();
  await page.getByRole("gridcell", { name: /e4 white p/ }).waitFor({ state: "visible", timeout: 15000 });
  results.push({ test: "local-study-recovery", status: "passed", detail: "e2-e4 survived a full page reload" });

  await page.getByRole("button", { name: "Import", exact: true }).click();
  await page.getByLabel("PGN game").fill("[Event \"Workflow regression\"]\n\n1. e4 e5 2. Nf3 Nc6");
  await page.getByRole("button", { name: "Load PGN" }).click();
  await page.getByText("PGN imported successfully").waitFor({ state: "visible", timeout: 10000 });
  await page.getByRole("gridcell", { name: /e5 black p/ }).waitFor({ state: "visible" });
  results.push({ test: "pgn-import", status: "passed", detail: "PGN loaded and resulting board position verified" });

  await page.getByRole("button", { name: "Import", exact: true }).click();
  await page.getByLabel("FEN position").fill("rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1");
  await page.getByRole("button", { name: "Load FEN" }).click();
  await page.getByText("FEN imported successfully").waitFor({ state: "visible", timeout: 10000 });
  await page.getByRole("gridcell", { name: /e4 white p/ }).waitFor({ state: "visible" });
  results.push({ test: "fen-import", status: "passed", detail: "FEN imported and board occupancy verified" });

  await page.getByLabel("Depth").selectOption("10");
  const analysisStartedAt = Date.now();
  await page.getByRole("button", { name: "Analyze position" }).click();
  await page.getByText("Stockfish analysis", { exact: true }).waitFor({ state: "visible", timeout: 60000 });
  const telemetry = page.getByLabel("Engine performance telemetry");
  await telemetry.waitFor({ state: "visible", timeout: 10000 });
  const telemetryText = await telemetry.innerText();
  assert.match(telemetryText, /nodes/);
  assert.match(telemetryText, /NPS/);
  const elapsedMs = Date.now() - analysisStartedAt;
  results.push({ test: "stockfish-wasm-runtime", status: "passed", elapsedMs, telemetry: telemetryText, detail: "Stockfish completed analysis and exposed search metrics" });

  assert.deepEqual(errors, [], "Workflow must not produce uncaught browser errors");
  results.push({ test: "browser-runtime-errors", status: "passed", detail: "No uncaught page errors" });
  await mkdir(resolve(process.cwd(), "test-results"), { recursive: true });
  await page.screenshot({ path: resolve(process.cwd(), "test-results/workflow-regression.png"), fullPage: true });
  await writeFile(resolve(process.cwd(), "test-results/workflow-regression.json"), JSON.stringify({ generatedAt: new Date().toISOString(), results }, null, 2));
  console.log(JSON.stringify(results, null, 2));
} catch (error) {
  results.push({ test: "workflow-suite", status: "failed", detail: String(error) });
  await mkdir(resolve(process.cwd(), "test-results"), { recursive: true });
  await writeFile(resolve(process.cwd(), "test-results/workflow-regression.json"), JSON.stringify({ generatedAt: new Date().toISOString(), results }, null, 2));
  throw error;
} finally {
  await context.close();
}