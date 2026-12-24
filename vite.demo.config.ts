import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  root: resolve(__dirname, "demo"),
  publicDir: resolve(__dirname, "demo/public"),
  plugins: [react(), tailwindcss()],
  // Keep each BetterOffice WASM worker URL relative to its package during dev.
  optimizeDeps: {
    exclude: [
      "@betteroffice/docx",
      "@betteroffice/xlsx",
      "@betteroffice/pptx",
      "@betteroffice/docx-react",
      "@betteroffice/xlsx-react",
      "@betteroffice/pptx-react",
    ],
  },
  server: {
    port: 5174,
  },
  build: {
    outDir: resolve(__dirname, "dist-demo"),
    emptyOutDir: true,
  },
});
