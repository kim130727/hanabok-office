#!/usr/bin/env node
/**
 * Generates `reports/compatibility-summary.md` from `compatibility/capabilities.json`
 * and all Contract-First JSON specs under `specs/`.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const cap = JSON.parse(fs.readFileSync(path.join(ROOT, "compatibility", "capabilities.json"), "utf8"));

function collectContracts(dir) {
  if (!fs.existsSync(dir)) return [];
  const list = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) list.push(...collectContracts(full));
    else if (entry.name.endsWith(".json") && entry.name !== "contract.schema.json") {
      list.push(JSON.parse(fs.readFileSync(full, "utf8")));
    }
  }
  return list.sort((a, b) => a.id.localeCompare(b.id));
}

const contracts = collectContracts(path.join(ROOT, "specs"));
const { summary } = cap;

const lines = [
  "# 하나복오피스 호환성 현황 리포트 (자동 생성)",
  "",
  `- **기준 명세**: \`${cap.specSource}\` (${cap.specVersion})`,
  `- **실사 기준일**: ${cap.auditedAt}`,
  `- **총 분류 / 기능 수**: ${summary.totalGroups}개 분류 / ${summary.totalFeatures}개 기능`,
  `- **상세 계약(Contract) 작성 수**: ${contracts.length}건`,
  "",
  "## 1. 제품별 · 우선순위별 규모",
  "",
  "| 제품 | 기능 수 | 기반 엔진 |",
  "|---|---:|---|",
  ...Object.entries(summary.byProduct).map(
    ([prod, count]) => `| ${prod} | ${count} | \`${cap.engines[prod]}\` |`,
  ),
  "",
  "## 2. 엔진 능력(Capability) 분포",
  "",
  "| Capability | 기능 수 | 비율 |",
  "|---|---:|---:|",
  ...Object.entries(summary.byCapability)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `| \`${k}\` | ${v} | ${((v / summary.totalFeatures) * 100).toFixed(1)}% |`),
  "",
  "## 3. 완료 단계(Status) 분포",
  "",
  "| Status | 기능 수 | 비율 |",
  "|---|---:|---:|",
  ...Object.entries(summary.byStatus)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `| \`${k}\` | ${v} | ${((v / summary.totalFeatures) * 100).toFixed(1)}% |`),
  "",
  "## 4. 상세 계약(Contract) 목록",
  "",
  "| ID | 기능명 | 우선순위 | Capability | Status | Verified |",
  "|---|---|---|---|---|---|",
  ...contracts.map(
    (c) => `| \`${c.id}\` | ${c.title} | ${c.priority} | \`${c.capability}\` | \`${c.status}\` | ${c.axes.verified ? "Yes" : "No"} |`,
  ),
  "",
];

const outPath = path.join(ROOT, "reports", "compatibility-summary.md");
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, lines.join("\n"), "utf8");
console.log(`Generated ${path.relative(ROOT, outPath)} (${contracts.length} contracts).`);
