import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const EXTERNAL_PACKAGES = [
  "react",
  "react-dom",
  "react/jsx-runtime",
  "lucide-react",
  "dompurify",
  "docx",
  "exceljs",
  "pdf-lib",
  "pptxgenjs",
  "@rhwp/core",
  "@rhwp/editor",
  "@betteroffice/fonts",
  "@betteroffice/docx",
  "@betteroffice/xlsx",
  "@betteroffice/pptx",
  "@betteroffice/docx-react",
  "@betteroffice/xlsx-react",
  "@betteroffice/pptx-react",
  "@betteroffice/docx-i18n",
  "@betteroffice/xlsx-i18n",
  "@betteroffice/pptx-i18n",
];

function isExternal(id: string): boolean {
  return EXTERNAL_PACKAGES.some((pkg) => id === pkg || id.startsWith(`${pkg}/`));
}

export default defineConfig({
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
  build: {
    outDir: "dist",
    emptyOutDir: false, // Preserve .d.ts files emitted by tsc -p tsconfig.build.json
    lib: {
      entry: resolve(__dirname, "src/index.ts"),
      formats: ["es"],
      fileName: "index",
      cssFileName: "office",
    },
    rollupOptions: {
      external: isExternal,
      output: {
        preserveModules: false,
      },
    },
  },
});
