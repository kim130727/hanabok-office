#!/usr/bin/env node
/**
 * OOXML Performance Benchmark (CORE-098).
 * Measures p50 / p95 execution latency (ms) and heap memory delta on golden
 * DOCX / XLSX / PPTX fixtures and writes `reports/performance.json`.
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";
import { inspectOoxmlPackage } from "./ooxml-inspector.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function percentile(sorted, p) {
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Number(sorted[idx].toFixed(3));
}

function measure(label, iterations, fn) {
  // Warmup
  fn();
  const heapBefore = process.memoryUsage().heapUsed;
  const times = [];
  for (let i = 0; i < iterations; i++) {
    const t0 = performance.now();
    fn();
    times.push(performance.now() - t0);
  }
  const heapAfter = process.memoryUsage().heapUsed;
  times.sort((a, b) => a - b);
  return {
    label,
    iterations,
    p50Ms: percentile(times, 50),
    p95Ms: percentile(times, 95),
    maxMs: Number(times[times.length - 1].toFixed(3)),
    heapDeltaKb: Number(((heapAfter - heapBefore) / 1024).toFixed(1)),
  };
}

const docxBuf = fs.readFileSync(path.join(ROOT, "fixtures", "docx", "korean-official-doc.docx"));
const xlsxBuf = fs.readFileSync(path.join(ROOT, "fixtures", "xlsx", "budget-summary.xlsx"));
const pptxBuf = fs.readFileSync(path.join(ROOT, "fixtures", "pptx", "worship-slides.pptx"));

const benchmarks = [
  measure("DOCX OPC inspect (korean-official-doc.docx)", 30, () => inspectOoxmlPackage(docxBuf, "docx")),
  measure("XLSX OPC inspect (budget-summary.xlsx)", 30, () => inspectOoxmlPackage(xlsxBuf, "xlsx")),
  measure("PPTX OPC inspect (worship-slides.pptx)", 30, () => inspectOoxmlPackage(pptxBuf, "pptx")),
];

const report = {
  schemaVersion: "1.0.0",
  recordedAt: new Date().toISOString(),
  environment: {
    node: process.version,
    platform: `${os.platform()}-${os.arch()}`,
    cpuCount: os.cpus().length,
  },
  fixtureSizesBytes: {
    docx: docxBuf.byteLength,
    xlsx: xlsxBuf.byteLength,
    pptx: pptxBuf.byteLength,
  },
  benchmarks,
};

const outPath = path.join(ROOT, "reports", "performance.json");
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(report, null, 2) + "\n", "utf8");
console.log("Recorded performance benchmark to reports/performance.json:");
for (const b of benchmarks) {
  console.log(` - ${b.label}: p50=${b.p50Ms}ms, p95=${b.p95Ms}ms, max=${b.maxMs}ms`);
}
