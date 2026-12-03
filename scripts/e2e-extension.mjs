import assert from "node:assert/strict";
import { resolve } from "node:path";
import { chromium } from "playwright";

const extensionPath = resolve(process.cwd(), "dist");
const context = await chromium.launchPersistentContext("", {
  headless: false,
  args: [
    `--disable-extensions-except=${extensionPath}`,
    `--load-extension=${extensionPath}`,
    "--no-sandbox",
    "--disable-dev-shm-usage"
  ]
});

try {
  let serviceWorker = context.serviceWorkers()[0];
  if (!serviceWorker) {
    serviceWorker = await context.waitForEvent("serviceworker", { timeout: 15000 });
  }
  const extensionId = new URL(serviceWorker.url()).host;
  assert.ok(extensionId, "Manifest V3 service worker must expose an extension ID");

  for (const entry of ["popup.html", "sidepanel.html"]) {
    const page = await context.newPage();
    const pageErrors = [];
    page.on("pageerror", error => pageErrors.push(error.message));
    await page.goto(`chrome-extension://${extensionId}/extension/${entry}`);
    await page.locator("#root").waitFor({ state: "attached", timeout: 15000 });
    await page.getByRole("grid", { name: "Interactive chessboard" }).waitFor({ state: "visible", timeout: 15000 });

    const squares = page.getByRole("gridcell");
    assert.equal(await squares.count(), 64, `${entry}: chessboard must render 64 squares`);
    await page.getByRole("gridcell", { name: "e2 white p" }).click();
    await page.getByRole("gridcell", { name: "e4" }).click();
    await page.getByRole("gridcell", { name: /e4 white p/ }).waitFor({ state: "visible" });
    assert.deepEqual(pageErrors, [], `${entry}: page must not throw runtime errors`);
    await page.close();
    console.log(`PASS ${entry}: loaded, rendered 64 squares and played e2-e4`);
  }
} finally {
  await context.close();
}
