import { access, readFile } from "node:fs/promises";
import { resolve, dirname, sep } from "node:path";

const root = resolve(process.cwd(), "dist");
const entryPoints = ["extension/popup.html", "extension/sidepanel.html"];
const required = [
  "manifest.json",
  ...entryPoints,
  "background.js",
  "engine/stockfish-19-lite-single.js",
  "engine/stockfish-19-lite-single.wasm",
  "engine/Copying.txt"
];

async function exists(path) {
  try { await access(resolve(root, path)); return true; }
  catch { return false; }
}

const failures = [];
for (const path of required) {
  if (!(await exists(path))) failures.push(`Missing packaged file: ${path}`);
}

let manifest;
try {
  manifest = JSON.parse(await readFile(resolve(root, "manifest.json"), "utf8"));
} catch (error) {
  failures.push(`Manifest is missing or invalid JSON: ${String(error)}`);
}

if (manifest) {
  if (manifest.manifest_version !== 3) failures.push("manifest_version must be 3");
  if (!manifest.name || !manifest.version) failures.push("Manifest name and version are required");
  if (manifest.background?.service_worker !== "background.js") failures.push("Unexpected background service worker path");
  if (manifest.action?.default_popup !== entryPoints[0]) failures.push(`Popup must target ${entryPoints[0]}`);
  if (manifest.side_panel?.default_path !== entryPoints[1]) failures.push(`Side panel must target ${entryPoints[1]}`);

  const permissions = manifest.permissions ?? [];
  const allowedPermissions = new Set(["storage", "sidePanel"]);
  for (const permission of permissions) {
    if (!allowedPermissions.has(permission)) failures.push(`Review unapproved extension permission: ${permission}`);
  }

  const csp = manifest.content_security_policy?.extension_pages ?? "";
  if (!csp.includes("'wasm-unsafe-eval'")) failures.push("Extension CSP must permit WebAssembly compilation");
  if (csp.includes("'unsafe-eval'")) failures.push("Extension CSP must not permit unsafe-eval");

  for (const page of entryPoints) {
    if (!(await exists(page))) continue;
    const html = await readFile(resolve(root, page), "utf8");
    if (!html.includes('id="root"')) failures.push(`${page} must contain the React root`);
    if (/<(?:script|link)[^>]+(?:src|href)=["']https?:\/\//i.test(html)) {
      failures.push(`${page} contains a remote script or stylesheet reference`);
    }
    const references = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)].map(match => match[1]);
    for (const reference of references) {
      if (/^(?:https?:|data:|#)/i.test(reference)) continue;
      const normalized = reference.startsWith("/")
        ? resolve(root, reference.slice(1))
        : resolve(root, dirname(page), reference);
      if (normalized !== root && !normalized.startsWith(root + sep)) {
        failures.push(`${page} contains a path escaping the package: ${reference}`);
        continue;
      }
      try { await access(normalized); }
      catch { failures.push(`${page} references a missing packaged asset: ${reference}`); }
    }
  }
}

if (failures.length) {
  console.error("CHESSMIND AI extension verification failed:");
  for (const failure of failures) console.error(` - ${failure}`);
  process.exitCode = 1;
} else {
  console.log("CHESSMIND AI extension package verified: Manifest V3, entry points, CSP, local assets and Stockfish files are present.");
}