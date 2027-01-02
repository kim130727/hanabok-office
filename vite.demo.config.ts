import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  worker: { format: "es" },
  root: resolve(__dirname, "demo"),
  publicDir: resolve(__dirname, "demo/public"),
  plugins: [react(), tailwindcss()],
  // Keep each BetterOffice WASM worker URL relative to its package during dev.
  optimizeDeps: {
    exclude: [
      "@betteroffice/fonts", // 글꼴 파일 URL은 패키지 모듈 위치를 기준으로 계산한다.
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
