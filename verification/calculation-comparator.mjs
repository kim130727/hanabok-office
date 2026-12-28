#!/usr/bin/env node
/**
 * Excel Calculation Comparator (CORE-095).
 * Compares cell formula & evaluated/cached values from an XLSX buffer against
 * expected Excel oracle assertions:
 *  - Integers: exact match
 *  - Floats: within explicit tolerance (default 1e-6)
 *  - Strings / Booleans / Excel Error Codes (#DIV/0!, #VALUE!, #NAME?, #N/A): exact match
 */
import { settings } from "./evidence.mjs";
import { inspectOoxmlPackage } from "./ooxml-inspector.mjs";

function decodeXmlEntities(str) {
  return str
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

/**
 * Extracts `<c r="A1" ...><f>...</f><v>...</v></c>` cells from a worksheet XML part.
 */
export function extractWorksheetCells(sheetXml) {
  const cells = new Map();
  const cellRegex = /<c\b([^>]*)>([\s\S]*?)<\/c>/g;
  let m;
  while ((m = cellRegex.exec(sheetXml)) !== null) {
    const attrs = m[1];
    const body = m[2];
    const ref = attrs.match(/\br="([A-Z]+\d+)"/)?.[1];
    if (!ref) continue;
    const type = attrs.match(/\bt="([^"]+)"/)?.[1] ?? "n";
    const rawFormula = body.match(/<f\b[^>]*>([\s\S]*?)<\/f>/)?.[1] ?? null;
    const formula = rawFormula !== null ? decodeXmlEntities(rawFormula) : null;
    const rawValue = body.match(/<v>([\s\S]*?)<\/v>/)?.[1] ?? null;
    const inlineText = body.match(/<is>[\s\S]*?<t[^>]*>([\s\S]*?)<\/t>[\s\S]*?<\/is>/)?.[1] ?? null;

    let value = inlineText !== null ? decodeXmlEntities(inlineText) : rawValue !== null ? decodeXmlEntities(rawValue) : null;
    if (type === "n" && rawValue !== null && rawValue !== "") {
      const num = Number(rawValue);
      if (!Number.isNaN(num)) value = num;
    } else if (type === "b") {
      value = rawValue === "1";
    }

    cells.set(ref, { ref, type, formula, value });
  }
  return cells;
}

/**
 * Compares XLSX worksheet cells against oracle expectations.
 * Each oracle case: { cell: "B5", expectedFormula?: string, expectedValue: number|string|boolean, tolerance?: number }
 */
export function compareXlsxCalculations(xlsxBuf, oracleCases, sheetPart = "xl/worksheets/sheet1.xml") {
  const report = inspectOoxmlPackage(xlsxBuf, "xlsx");
  const failures = [];
  if (!report.ok) {
    return { ok: false, passed: 0, total: oracleCases.length, failures: report.errors };
  }

  const sheetXml = report.readPartText(sheetPart);
  if (!sheetXml) {
    return { ok: false, passed: 0, total: oracleCases.length, failures: [`Missing worksheet part: ${sheetPart}`] };
  }

  const cells = extractWorksheetCells(sheetXml);
  let passed = 0;

  for (const c of oracleCases) {
    const actual = cells.get(c.cell);
    if (!actual) {
      failures.push(`${c.cell}: cell not found in ${sheetPart}`);
      continue;
    }
    if (c.expectedFormula && actual.formula !== c.expectedFormula) {
      failures.push(`${c.cell}: formula mismatch (expected "${c.expectedFormula}", got "${actual.formula}")`);
      continue;
    }

    const exp = c.expectedValue;
    const act = actual.value;
    let valueMatches = false;

    if (typeof exp === "number" && typeof act === "number") {
      if (Number.isInteger(exp) && c.tolerance === undefined) {
        valueMatches = act === exp;
      } else {
        const tol = c.tolerance ?? settings.floatTolerance;
        valueMatches = Math.abs(act - exp) <= tol;
      }
    } else {
      valueMatches = act === exp;
    }

    if (!valueMatches) {
      failures.push(`${c.cell}: value mismatch (expected ${JSON.stringify(exp)}, got ${JSON.stringify(act)})`);
      continue;
    }
    passed++;
  }

  return {
    ok: failures.length === 0,
    passed,
    total: oracleCases.length,
    failures,
  };
}
