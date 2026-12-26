#!/usr/bin/env node
/**
 * Office Oracle Baseline Checker (CORE-094).
 * Runs structural & calculation oracle assertions against `oracle-baseline.json`
 * without requiring Microsoft Office to be installed at runtime (Section 4.3).
 * When `referenceOffice.pinnedBuild` is populated by a Windows Office capture run,
 * features can be promoted from `roundtrip-tested` to `compatibility-verified`.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { inspectOoxmlPackage } from "../ooxml-inspector.mjs";
import { compareXlsxCalculations } from "../calculation-comparator.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");
const BASELINE_PATH = path.join(__dirname, "oracle-baseline.json");

export function runOracleBaselineCheck(rootDir = ROOT) {
  const baseline = JSON.parse(fs.readFileSync(BASELINE_PATH, "utf8"));
  const results = [];

  for (const fx of baseline.fixtures) {
    const fullPath = path.join(rootDir, fx.path);
    const buf = fs.readFileSync(fullPath);
    const rep = inspectOoxmlPackage(buf, fx.format);
    const structOk =
      rep.ok &&
      rep.partCount >= fx.minParts &&
      rep.totalRelationships >= fx.minRelationships &&
      !rep.securityFlags.hasVbaMacros &&
      !rep.securityFlags.hasOleObjects;

    let calcOk = true;
    let calcDetail = "n/a";
    if (fx.oracleCells && fx.oracleCells.length > 0) {
      const calc = compareXlsxCalculations(buf, fx.oracleCells);
      calcOk = calc.ok;
      calcDetail = calc.ok ? `${calc.passed}/${calc.total} matched` : calc.failures.join("; ");
    }

    results.push({
      id: fx.id,
      ok: structOk && calcOk,
      parts: rep.partCount,
      relationships: rep.totalRelationships,
      calcDetail,
    });
  }

  return {
    ok: results.every((r) => r.ok),
    officeBuildPinned: Boolean(baseline.referenceOffice.pinnedBuild),
    pinnedBuild: baseline.referenceOffice.pinnedBuild,
    results,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const report = runOracleBaselineCheck(ROOT);
  for (const r of report.results) {
    console.log(`[${r.ok ? "PASS" : "FAIL"}] ${r.id}: ${r.parts} parts, ${r.relationships} rels, calc=${r.calcDetail}`);
  }
  console.log(
    `Office Oracle status: ${report.officeBuildPinned ? `PINNED (${report.pinnedBuild})` : "DRY-RUN (Windows Office build not pinned yet — axes.verified remains false)"}`,
  );
  if (!report.ok) process.exit(1);
}
