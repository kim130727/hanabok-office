import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import pkg from "./package.json" with { type: "json" };

export default defineConfig({
  root: resolve(__dirname, "desktop/web"),
  base: "./",
  publicDir: false,
  plugins: [react(), tailwindcss()],
  define: {
    __OFFICE_VERSION__: JSON.stringify(pkg.version),
  },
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
    port: 5175,
  },
  build: {
    outDir: resolve(__dirname, "desktop/web-dist"),
    emptyOutDir: true,
  },
});
