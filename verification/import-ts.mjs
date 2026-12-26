import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { randomUUID } from "node:crypto";
const ROOT = fileURLToPath(new URL("../", import.meta.url));
import ts from "typescript";

export async function importTsModule(relPath) {
  const src = fs.readFileSync(path.join(ROOT, relPath), "utf8");
  const out = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  // pptxgenjs@4.0.1 ships an ESM entry without "type":"module"; load via CJS in Node tests
  const code = out.outputText.replace(
    /import\(["']pptxgenjs["']\)/g,
    `Promise.resolve({ default: (await import("node:module")).createRequire(import.meta.url)("pptxgenjs") })`,
  );
  const cacheDir = path.join(ROOT, "node_modules", ".cache");
  fs.mkdirSync(cacheDir, { recursive: true });
  const tmpFile = path.join(cacheDir, `hanabok-test-${path.basename(relPath, ".ts")}-${randomUUID()}.mjs`);
  fs.writeFileSync(tmpFile, code, "utf8");
  try {
    return await import(pathToFileURL(tmpFile).href);
  } finally {
    fs.rmSync(tmpFile, { force: true });
  }
}
