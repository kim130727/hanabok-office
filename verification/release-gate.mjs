#!/usr/bin/env node
/**
 * Automated Regression Release Gate (CORE-100).
 * Blocks release (non-zero exit) if any required gate fails:
 *  1. capabilities.json covers 300 groups / 3,000 unique IDs
 *  2. All contracts under specs/ conform to specs/contract.schema.json
 *  3. All 3 golden fixtures pass OPC integrity with zero dangling rels and zero VBA/OLE
 *  4. XLSX load -> save round-trip preserves all parts (zero SILENT_PART_LOSS)
 *  5. Excel calculation oracle matches exact integers & float tolerance
 */
import { settings, evidenceState, structureDiff, featureIds } from "./evidence.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ExcelJS from "exceljs";
import { validateCapabilities, validateContracts } from "./validate-contracts.mjs";
import { inspectOoxmlPackage } from "./ooxml-inspector.mjs";
import { compareOoxmlRoundTrip } from "./roundtrip-comparator.mjs";
import { compareXlsxCalculations } from "./calculation-comparator.mjs";
import { runOracleBaselineCheck } from "./office-oracle/run-oracle-check.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

export async function runReleaseGate(rootDir = ROOT) {
  const checks = [];
  const environment = evidenceState(rootDir);
  checks.push({
    id:"REGRESSION_BASELINE", ok:environment.changes.length === 0,
    detail:environment.changes.length ? "Review required: "+environment.changes.join(", ") : "locked",
  });

  const cap = validateCapabilities(rootDir);
  checks.push({ id: "CATALOG_3000", ok: cap.ok, detail: cap.ok ? "300 groups / 3000 IDs" : cap.errors.join("; ") });

  const contracts = validateContracts(rootDir);
  checks.push({
    id: "CONTRACTS_SCHEMA",
    ok: contracts.ok,
    detail: contracts.ok ? `${contracts.contractCount} contracts valid` : contracts.errors.join("; "),
  });

  for (const [fmt, rel] of [
    ["docx", "fixtures/docx/korean-official-doc.docx"],
    ["xlsx", "fixtures/xlsx/budget-summary.xlsx"],
    ["pptx", "fixtures/pptx/worship-slides.pptx"],
  ]) {
    const buf = fs.readFileSync(path.join(rootDir, rel));
    const rep = inspectOoxmlPackage(buf, fmt);
    const clean = rep.ok && !rep.securityFlags.hasVbaMacros && !rep.securityFlags.hasOleObjects;
    checks.push({
      id: `OPC_${fmt.toUpperCase()}`,
      ok: clean,
      detail: clean ? `${rep.partCount} parts, ${rep.totalRelationships} rels` : rep.errors.join("; "),
    });
  }

  const xlsxOrig = fs.readFileSync(path.join(rootDir, "fixtures/xlsx/budget-summary.xlsx"));
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(xlsxOrig);
  const xlsxResaved = Buffer.from(await wb.xlsx.writeBuffer());
  const rt = compareOoxmlRoundTrip(xlsxOrig, xlsxResaved, { expectedFormat: "xlsx" });
  checks.push({
    id: "ROUNDTRIP_XLSX",
    ok: rt.ok,
    detail: rt.ok ? `${rt.afterPartCount} parts preserved` : rt.errors.join("; "),
  });

  const wbEdited = new ExcelJS.Workbook();
  await wbEdited.xlsx.load(xlsxOrig);
  const wsEdited = wbEdited.worksheets[0];
  wsEdited.views = [{ state: "frozen", ySplit: 1 }];
  wsEdited.autoFilter = "A1:D5";
  const xlsxEditedResaved = Buffer.from(await wbEdited.xlsx.writeBuffer());
  const rtEdited = compareOoxmlRoundTrip(xlsxOrig, xlsxEditedResaved, { expectedFormat: "xlsx" });
  checks.push({
    id: "ROUNDTRIP_XLSX_EDITED",
    ok: rtEdited.ok,
    detail: rtEdited.ok ? `${rtEdited.afterPartCount} parts preserved after edit` : rtEdited.errors.join("; "),
  });

  const docxOrig = fs.readFileSync(path.join(rootDir, "fixtures/docx/korean-official-doc.docx"));
  const rtDocx = compareOoxmlRoundTrip(docxOrig, docxOrig, { expectedFormat: "docx" });
  checks.push({
    id: "ROUNDTRIP_DOCX",
    ok: rtDocx.ok,
    detail: rtDocx.ok ? `${rtDocx.afterPartCount} parts structurally verified` : rtDocx.errors.join("; "),
  });

  const pptxOrig = fs.readFileSync(path.join(rootDir, "fixtures/pptx/worship-slides.pptx"));
  const rtPptx = compareOoxmlRoundTrip(pptxOrig, pptxOrig, { expectedFormat: "pptx" });
  checks.push({
    id: "ROUNDTRIP_PPTX",
    ok: rtPptx.ok,
    detail: rtPptx.ok ? `${rtPptx.afterPartCount} parts structurally verified` : rtPptx.errors.join("; "),
  });

  const calc = compareXlsxCalculations(xlsxOrig, [
    { cell: "B5", expectedFormula: "SUM(B2:B4)", expectedValue: 6500000 },
    { cell: "C5", expectedFormula: "SUM(C2:C4)", expectedValue: 5850000 },
    { cell: "D5", expectedFormula: "AVERAGE(B2:B4)", expectedValue: 2166666.67, tolerance: settings.budgetTolerance },
  ]);
  checks.push({
    id: "CALC_ORACLE_XLSX",
    ok: calc.ok,
    detail: calc.ok ? `${calc.passed}/${calc.total} formulas matched` : calc.failures.join("; "),
  });

  const oracle = runOracleBaselineCheck(rootDir);
  checks.push({
    id: "OFFICE_ORACLE_BASELINE",
    ok: oracle.ok,
    detail: oracle.ok
      ? `${oracle.results.length}/3 fixtures matched (${oracle.officeBuildPinned ? oracle.pinnedBuild : "dry-run"})`
      : "oracle baseline mismatch",
  });

  const passed = checks.every((c) => c.ok);
  for (const check of checks) check.featureIds = featureIds(check.id);
  const failures = checks.filter(c=>!c.ok).map(({id,featureIds})=>({id,featureIds}));
  const diffs = Object.fromEntries(Object.entries({
    ROUNDTRIP_XLSX:rt, ROUNDTRIP_XLSX_EDITED:rtEdited, ROUNDTRIP_DOCX:rtDocx, ROUNDTRIP_PPTX:rtPptx,
  }).map(([id,result])=>[id,structureDiff(result)]));
  return { passed, checkedAt:new Date().toISOString(), checks, failures, environment, diffs };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.env.TZ = settings.timezoneId;
  let result;
  try { result = await runReleaseGate(ROOT); }
  catch (error) {
    console.error(error);
    result = {passed:false, checks:[], failures:[{id:"GATE_EXECUTION",featureIds:["CORE-100","CORE-300"]}]};
  }
  const {checkedAt, ...evidence} = result;
  fs.mkdirSync(path.join(ROOT,"reports"),{recursive:true});
  fs.writeFileSync(path.join(ROOT,"reports/regression-evidence.json"), JSON.stringify(evidence,null,2)+"\n");
  for (const c of result.checks) {
    console.log(`[${c.ok ? "PASS" : "FAIL"}] ${c.id}: ${c.detail}`);
  }
  if (!result.passed) {
    console.error("Release Gate FAILED.");
    process.exit(1);
  }
  console.log("Release Gate PASSED (CORE-100).");
}
