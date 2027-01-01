import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import pkg from "./package.json" with { type: "json" };

export default defineConfig({
  worker: { format: "es" },
  root: resolve(__dirname, "desktop/web"),
  base: "./",
  publicDir: false,
  plugins: [react(), tailwindcss()],
  define: {
    __OFFICE_VERSION__: JSON.stringify(pkg.version),
  },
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
    port: 5175,
  },
  build: {
    outDir: resolve(__dirname, "desktop/web-dist"),
    emptyOutDir: true,
  },
});
