import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react()],
  publicDir: "extension/public",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        popup: resolve(fileURLToPath(new URL(".", import.meta.url)), "extension/popup.html"),
        sidepanel: resolve(fileURLToPath(new URL(".", import.meta.url)), "extension/sidepanel.html")
      }
    }
  }
});