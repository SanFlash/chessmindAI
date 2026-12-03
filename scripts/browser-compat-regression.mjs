import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium, firefox } from "playwright";

const port = 4173;
const origin = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "preview", "--host", "127.0.0.1", "--port", String(port), "--strictPort"], { stdio: ["ignore", "pipe", "pipe"] });
let serverOutput = "";
server.stdout.on("data", chunk => { serverOutput += chunk.toString(); });
server.stderr.on("data", chunk => { serverOutput += chunk.toString(); });
const browsers = [{ name: "Chromium", engine: chromium }, { name: "Firefox", engine: firefox }];

try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (server.exitCode !== null) break;
    try {
      // The build intentionally has no root index.html; probe a real extension entry.
      const response = await fetch(`${origin}/extension/popup.html`);
      if (response.ok) { ready = true; break; }
    } catch {}
    await delay(250);
  }
  assert.ok(ready, `Vite preview server must serve the popup entry. Output: ${serverOutput}`);

  for (const browserConfig of browsers) {
    const browser = await browserConfig.engine.launch({ headless: true });
    try {
      for (const entry of ["extension/popup.html", "extension/sidepanel.html"]) {
        const context = await browser.newContext({ acceptDownloads: true });
        const page = await context.newPage();
        const errors = [];
        const failedRequests = [];
        page.on("pageerror", error => errors.push(error.message));
        page.on("requestfailed", request => failedRequests.push({ url: request.url(), error: request.failure()?.errorText }));
        // Simulate data written by the previous localStorage/extension-storage version.
        await page.addInitScript(() => {
          localStorage.setItem("chessmind.coach-progress.v1", JSON.stringify({ solvedExerciseIds: ["legacy-migration"] }));
        });
        await page.goto(`${origin}/${entry}`);
        await page.getByRole("grid", { name: "Interactive chessboard" }).waitFor({ state: "visible", timeout: 15000 });
        const squares = page.locator(".board button");
        await squares.first().waitFor({ state: "attached", timeout: 10000 }).catch(async () => {
          const diagnostics = await page.evaluate(() => ({
            title: document.title,
            url: location.href,
            readyState: document.readyState,
            bodyHtml: document.body.innerHTML.slice(0, 5000),
            rootText: document.querySelector("#root")?.textContent?.slice(0, 500),
            rootHtml: document.querySelector("#root")?.innerHTML?.slice(0, 3000),
            gridCount: document.querySelectorAll("[role=grid]").length,
            boardCount: document.querySelectorAll(".board").length,
            squareCount: document.querySelectorAll(".square").length
          }));
          console.error(`Browser DOM diagnostics for ${browserConfig.name} ${entry}: ${JSON.stringify({ ...diagnostics, errors, failedRequests })}`);
          throw new Error("Chessboard buttons were not rendered.");
        });
        assert.equal(await squares.count(), 64, `${browserConfig.name} ${entry}: 64 squares`);
        await page.locator('.square[aria-label="e2 white p"]').click();
        await page.locator('.square[aria-label="e4"]').click();
        await page.locator('.square[aria-label^="e4 white p"]').waitFor({ state: "visible" });

        const migrated = await page.evaluate(async () => {
          const db = await new Promise((resolve, reject) => {
            const request = indexedDB.open("chessmind-local", 1);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
          });
          return await new Promise((resolve, reject) => {
            const request = db.transaction("records", "readonly").objectStore("records").get("chessmind.coach-progress.v1");
            request.onsuccess = () => resolve(request.result?.value ?? null);
            request.onerror = () => reject(request.error);
          });
        });
        assert.deepEqual(migrated, { solvedExerciseIds: ["legacy-migration"] }, "legacy data should migrate into IndexedDB");

        const downloadReady = page.waitForEvent("download");
        await page.getByRole("button", { name: /Export profile/ }).click();
        const download = await downloadReady;
        assert.match(download.suggestedFilename(), /^chessmind-profile-.*\.json$/, "profile backup should download as JSON");

        page.on("dialog", dialog => dialog.accept());
        const backup = { schema: "chessmind-profile", version: 1, exportedAt: new Date().toISOString(), data: { "chessmind.coach-progress.v1": { solvedExerciseIds: ["browser-smoke"] } } };
        await page.locator('input[type="file"]').last().setInputFiles({ name: "browser-smoke-backup.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(backup)) });
        await page.getByRole("status").filter({ hasText: "Backup restored" }).waitFor({ state: "visible" });
        const restored = await page.evaluate(async () => await new Promise((resolve, reject) => {
          const request = indexedDB.open("chessmind-local", 1);
          request.onerror = () => reject(request.error);
          request.onsuccess = () => {
            const read = request.result.transaction("records", "readonly").objectStore("records").get("chessmind.coach-progress.v1");
            read.onsuccess = () => resolve(read.result?.value ?? null);
            read.onerror = () => reject(read.error);
          };
        }));
        assert.deepEqual(restored, { solvedExerciseIds: ["browser-smoke"] }, "profile data should restore to IndexedDB");
        // Reload verifies that partial/older coach-progress records are normalized safely.
        await page.reload();
        await page.getByRole("grid", { name: "Interactive chessboard" }).waitFor({ state: "visible", timeout: 15000 });
        assert.equal(await page.locator(".board button").count(), 64, "board should survive a reload after backup restore");
        assert.deepEqual(errors, [], `${browserConfig.name} ${entry}: no page errors`);
        await context.close();
        console.log(`PASS ${browserConfig.name} ${entry}: board, IndexedDB migration, backup and restore`);
      }
    } finally {
      await browser.close();
    }
  }
} finally {
  server.kill("SIGTERM");
}
