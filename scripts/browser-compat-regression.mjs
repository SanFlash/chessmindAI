import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { chromium, firefox } from "playwright";

const port = 4173;
const origin = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "preview", "--host", "127.0.0.1", "--port", String(port), "--strictPort"], { stdio: "ignore" });
const browsers = [{ name: "Chromium", engine: chromium }, { name: "Firefox", engine: firefox }];
try {
  let ready = false;
  for (let attempt = 0; attempt < 40; attempt += 1) {
    try { const response = await fetch(origin); if (response.ok) { ready = true; break; } } catch {}
    await delay(250);
  }
  assert.ok(ready, "Vite preview server must start");
  for (const browserConfig of browsers) {
    const browser = await browserConfig.engine.launch({ headless: true });
    try {
      for (const entry of ["extension/popup.html", "extension/sidepanel.html"]) {
        const page = await browser.newPage();
        const errors = [];
        page.on("pageerror", error => errors.push(error.message));
        await page.goto(`${origin}/${entry}`);
        await page.getByRole("grid", { name: "Interactive chessboard" }).waitFor({ state: "visible", timeout: 15000 });
        assert.equal(await page.getByRole("gridcell").count(), 64, `${browserConfig.name} ${entry}: 64 squares`);
        await page.getByRole("gridcell", { name: "e2 white p" }).click();
        await page.getByRole("gridcell", { name: "e4" }).click();
        await page.getByRole("gridcell", { name: /e4 white p/ }).waitFor({ state: "visible" });
        const downloadReady = page.waitForEvent("download");
        await page.getByRole("button", { name: /Export profile/ }).click();
        const download = await downloadReady;
        assert.match(download.suggestedFilename(), /^chessmind-profile-.*\\.json$/, "profile backup should download as JSON");
        page.on("dialog", dialog => dialog.accept());
        const backup = { schema: "chessmind-profile", version: 1, exportedAt: new Date().toISOString(), data: { "chessmind.coach-progress.v1": { solvedExerciseIds: ["browser-smoke"] } } };
        await page.locator('input[type="file"]').last().setInputFiles({ name: "browser-smoke-backup.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(backup)) });
        await page.getByRole("status").filter({ hasText: "Backup restored" }).waitFor({ state: "visible" });
        assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem("chessmind.coach-progress.v1") || "{}")), { solvedExerciseIds: ["browser-smoke"] }, "profile data should restore to local storage");
        assert.deepEqual(errors, [], `${browserConfig.name} ${entry}: no page errors`);
        await page.close();
        console.log(`PASS ${browserConfig.name} ${entry}: board rendered and e2-e4 succeeded`);
      }
    } finally { await browser.close(); }
  }
} finally { server.kill("SIGTERM"); }
