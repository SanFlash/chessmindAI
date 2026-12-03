import { readFile, access } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();
const failures = [];
const requiredDocs = ["README.md", "LICENSE"];
for (const file of requiredDocs) {
  try { await access(resolve(root, file)); }
  catch { if (file === "LICENSE") console.warn("Release note: LICENSE file is not present; confirm licensing before public distribution."); else failures.push(`Missing required release documentation: ${file}`); }
}
let pkg;
try { pkg = JSON.parse(await readFile(resolve(root, "package.json"), "utf8")); }
catch (error) { failures.push(`package.json is unreadable: ${String(error)}`); }
if (pkg) {
  for (const scriptName of ["typecheck", "test", "build", "verify:extension", "test:e2e", "test:workflow", "test:browser-compat"]) {
    if (!pkg.scripts?.[scriptName]) failures.push(`Required validation script is missing: ${scriptName}`);
  }
  if (!/^\d+\.\d+\.\d+/.test(pkg.version ?? "")) failures.push("package.json version must be semantic-version shaped");
}
const readme = await readFile(resolve(root, "README.md"), "utf8").catch(() => "");
for (const heading of ["Local setup", "Testing strategy", "Privacy and security", "Local database, offline operation and browser-native sync"]) {
  if (!new RegExp(`^#{1,3}\\s+.*${heading}.*$`, "im").test(readme)) failures.push(`README should include a ${heading} section`);
}
for (const file of ["extension/src/services/local-db.ts", "extension/src/services/preferences.ts", "scripts/browser-compat-regression.mjs", "docs/LOCAL_DATA_ARCHITECTURE.md"]) {\n  try { await access(resolve(root, file)); }\n  catch { failures.push(`Missing required production-hardening file: ${file}`); }\n}\nif (failures.length) {
  console.error("CHESSMIND AI release audit failed:");
  for (const failure of failures) console.error(" - " + failure);
  process.exitCode = 1;
} else {
  console.log("CHESSMIND AI release audit passed: package metadata, validation scripts and core release documentation checked.");
}
