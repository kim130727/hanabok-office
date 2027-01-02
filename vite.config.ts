import { copyFileSync, mkdirSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const FONT_OTF_DIR = resolve(__dirname, "font/Kimjungchul_Font/otf");

/**
 * Vite 라이브러리 모드(build.lib)는 기본적으로 CSS url() 에셋을 base64로 인라인한다.
 * 대용량 한글 OTF 폰트가 dist/office.css에 인라인되는 것을 막고 dist/fonts/로 분리 복사한다.
 */
function externalizeOfficeFonts(): Plugin {
  return {
    name: "hanabok-externalize-office-fonts",
    enforce: "pre",
    transform(code, id) {
      if (id.replace(/\\/g, "/").endsWith("/src/styles/office.css")) {
        return code.replaceAll("../../font/Kimjungchul_Font/otf/", "./fonts/");
      }
      return null;
    },
    writeBundle() {
      const outFontsDir = resolve(__dirname, "dist/fonts");
      mkdirSync(outFontsDir, { recursive: true });
      for (const file of readdirSync(FONT_OTF_DIR)) {
        if (file.endsWith(".otf")) {
          copyFileSync(resolve(FONT_OTF_DIR, file), resolve(outFontsDir, file));
        }
      }
    },
  };
}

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
  worker: { format: "es" },
  // Only the web library delegates durable storage to the host.
  define: { __HANABOK_HOST_PACKAGE__: "true" },
  plugins: [externalizeOfficeFonts(), react(), tailwindcss()],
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
    emptyOutDir: true, // Emit declarations after Vite clears old hashed chunks.
    lib: {
      entry: { index: resolve(__dirname, "src/index.ts"), serverAccess: resolve(__dirname, "src/serverAccess.ts") },
      formats: ["es"],
      fileName: (_format, name) => name + ".js",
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
