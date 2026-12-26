#!/usr/bin/env node
/**
 * Generates both `reports/compatibility-summary.md` and machine-readable
 * `reports/compatibility.json` (Section 10 & 11 of v2.0 spec) from
 * `compatibility/capabilities.json` and all Contract-First JSON specs under `specs/`.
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

const implementedStatuses = new Set(["implemented", "unit-tested", "roundtrip-tested", "compatibility-verified"]);
const implementedFeatures = Object.entries(summary.byStatus)
  .filter(([k]) => implementedStatuses.has(k))
  .reduce((acc, [, v]) => acc + v, 0);
const verifiedFeatures = summary.byStatus["compatibility-verified"] ?? 0;
const roundtripTestedFeatures = summary.byStatus["roundtrip-tested"] ?? 0;
const unitTestedFeatures = summary.byStatus["unit-tested"] ?? 0;
const unsupportedFeatures = summary.byCapability["unsupported"] ?? 0;
const preserveOnlyFeatures = summary.byCapability["preserve-only"] ?? 0;
const untestedFeatures = summary.totalFeatures - verifiedFeatures;

const metrics = {
  schemaVersion: "1.0.0",
  specVersion: cap.specVersion,
  auditedAt: cap.auditedAt,
  totalGroups: summary.totalGroups,
  totalFeatures: summary.totalFeatures,
  contractCount: contracts.length,
  implementationRate: Number(((implementedFeatures / summary.totalFeatures) * 100).toFixed(1)),
  verificationRate: Number(((verifiedFeatures / summary.totalFeatures) * 100).toFixed(1)),
  counts: {
    implemented: implementedFeatures,
    roundtripTested: roundtripTestedFeatures,
    unitTested: unitTestedFeatures,
    compatibilityVerified: verifiedFeatures,
    untested: untestedFeatures,
    unsupported: unsupportedFeatures,
    preserveOnly: preserveOnlyFeatures,
  },
  byProduct: summary.byProduct,
  byPriority: summary.byPriority,
  byCapability: summary.byCapability,
  byStatus: summary.byStatus,
  contracts: contracts.map((c) => ({
    id: c.id,
    title: c.title,
    priority: c.priority,
    capability: c.capability,
    status: c.status,
    verified: Boolean(c.axes?.verified),
  })),
};

const reportsDir = path.join(ROOT, "reports");
fs.mkdirSync(reportsDir, { recursive: true });
fs.writeFileSync(path.join(reportsDir, "compatibility.json"), JSON.stringify(metrics, null, 2) + "\n", "utf8");

const lines = [
  "# 하나복오피스 호환성 현황 리포트 (자동 생성)",
  "",
  `- **기준 명세**: \`${cap.specSource}\` (${cap.specVersion})`,
  `- **실사 기준일**: ${cap.auditedAt}`,
  `- **총 분류 / 기능 수**: ${summary.totalGroups}개 분류 / ${summary.totalFeatures}개 기능`,
  `- **상세 계약(Contract) 작성 수**: ${contracts.length}건`,
  `- **기능 구현률 (참고 지표)**: ${metrics.implementationRate}% (${implementedFeatures} / ${summary.totalFeatures})`,
  `- **기준 Office 검증률**: ${metrics.verificationRate}% (${verifiedFeatures} / ${summary.totalFeatures}, 미시험 ${untestedFeatures} · 미지원 ${unsupportedFeatures} · 보존 전용 ${preserveOnlyFeatures})`,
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

fs.writeFileSync(path.join(reportsDir, "compatibility-summary.md"), lines.join("\n"), "utf8");
console.log(`Generated reports/compatibility.json and reports/compatibility-summary.md (${contracts.length} contracts).`);
