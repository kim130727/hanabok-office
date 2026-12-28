import { zipSync } from "fflate";
import CRC32 from "crc-32";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

import { validateCapabilities, validateContracts } from "../verification/validate-contracts.mjs";
import { inspectOoxmlPackage, readZipEntries } from "../verification/ooxml-inspector.mjs";
import { checkOfficeSave } from "../src/adapters/office/officeSaveGuard.js";
import { inspectMarkup } from "../verification/markup-compatibility.mjs";
import { compareOoxmlRoundTrip } from "../verification/roundtrip-comparator.mjs";
import { compareXlsxCalculations } from "../verification/calculation-comparator.mjs";
import { runReleaseGate } from "../verification/release-gate.mjs";
import ExcelJS from "exceljs";
import { importTsModule } from "../verification/import-ts.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

/**
 * Minimal uncompressed (method=0) ZIP builder for security negative tests
 * (CORE-001 dangling rels, CORE-066 XXE DOCTYPE, CORE-067 path traversal, CORE-069 macros/OLE).
 */
function buildStoredZip(files) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const [name, content] of Object.entries(files)) {
    const nameBuf = Buffer.from(name, "utf8");
    const dataBuf = Buffer.isBuffer(content) ? content : Buffer.from(content, "utf8");

    const lfh = Buffer.alloc(30);
    lfh.writeUInt32LE(0x04034b50, 0);
    lfh.writeUInt16LE(20, 4);
    lfh.writeUInt16LE(0, 6);
    lfh.writeUInt16LE(0, 8); // store
    const crc = CRC32.buf(dataBuf) >>> 0;
    lfh.writeUInt32LE(crc, 14);
    lfh.writeUInt32LE(dataBuf.length, 18);
    lfh.writeUInt32LE(dataBuf.length, 22);
    lfh.writeUInt16LE(nameBuf.length, 26);
    lfh.writeUInt16LE(0, 28);
    localParts.push(lfh, nameBuf, dataBuf);

    const cdh = Buffer.alloc(46);
    cdh.writeUInt32LE(0x02014b50, 0);
    cdh.writeUInt16LE(20, 4);
    cdh.writeUInt16LE(20, 6);
    cdh.writeUInt16LE(0, 10); // store
    cdh.writeUInt32LE(crc, 16);
    cdh.writeUInt32LE(dataBuf.length, 20);
    cdh.writeUInt32LE(dataBuf.length, 24);
    cdh.writeUInt16LE(nameBuf.length, 28);
    cdh.writeUInt32LE(offset, 42);
    centralParts.push(cdh, nameBuf);

    offset += lfh.length + nameBuf.length + dataBuf.length;
  }

  const cdBuf = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  const count = Object.keys(files).length;
  eocd.writeUInt16LE(count, 8);
  eocd.writeUInt16LE(count, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);

  return Buffer.concat([...localParts, cdBuf, eocd]);
}


test("CORE-101~107 ZIP names, integrity and independent limits", () => {
  const zip = buildStoredZip({ "a.bin": "abc", "b.bin": "xyz" });
  const duplicate = Buffer.from(zip.toString("latin1").replaceAll("b.bin", "a.bin"), "latin1");
  assert.throws(() => readZipEntries(duplicate), /ZIP_DUPLICATE/);
  assert.throws(() => readZipEntries(buildStoredZip({ "a/b": "", "a/./b": "" })), /ZIP_DUPLICATE/);
  for (const path of ["/root", "C:/root", "./D:/root", "../root"]) {
    assert.throws(() => readZipEntries(buildStoredZip({ [path]: "" })), /ZIP_PATH_TRAVERSAL/);
  }
  assert.equal(readZipEntries(buildStoredZip({ "a//b": "ok" })).readEntryBytes("a/b").toString(), "ok");
  for (const limits of [{ maxEntries: 1 }, { maxTotalUncompressedBytes: 5 }, { maxCompressionRatio: 0.9 }]) {
    assert.throws(() => readZipEntries(zip, limits), /ZIP_BOMB_GUARD/);
  }
  assert.equal(readZipEntries(zip, { maxEntries: 2, maxTotalUncompressedBytes: 6, maxCompressionRatio: 1 }).entries.size, 2);
  zip[zip.indexOf("xyz")] ^= 1;
  assert.throws(() => inspectOoxmlPackage(zip), /ZIP_CRC: b.bin/);
});

test("CORE-104 bounded streaming checks actual output and Uint8Array offsets", () => {
  const data = Uint8Array.from({ length: 512 * 1024 }, (_, i) => (i * i + (i >>> 8)) % 251);
  const archive = zipSync({ "media.bin": data });
  const padded = new Uint8Array(archive.length + 16);
  padded.set(archive, 8);
  const bytes = padded.subarray(8, 8 + archive.length);
  assert.deepEqual(readZipEntries(bytes).readEntryBytes("media.bin"), Buffer.from(data));
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const directory = view.getUint32(bytes.length - 6, true);
  view.setUint32(directory + 24, 32, true);
  assert.throws(() => readZipEntries(bytes).readEntryBytes("media.bin"), /ZIP_BOMB_GUARD/);
});

test("CORE-108~110 OPC relative targets, scoped IDs and required content types", () => {
  const types = '<Types><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>';
  const inspect = (target, extra = "", manifest = types) => inspectOoxmlPackage(buildStoredZip({
    "[Content_Types].xml": manifest,
    "_rels/.rels": '<Relationships><Relationship Id="a" Target="/word/document.xml"/></Relationships>',
    "word/document.xml": "<doc/>",
    "word/_rels/document.xml.rels": "<Relationships><Relationship Id='a' Target='" + target + "'/>" + extra + "</Relationships>",
    "shared/info.xml": "<info/>",
  }), "docx");
  assert.deepEqual(inspect("../shared/info.xml#section").errors, []);
  assert.equal(inspect("../../shared/info.xml").danglingTargets.length, 1);
  assert.match(inspect("document.xml", '<Relationship Id="a" TargetMode="External" Target="https://example.org"/>').errors.join(), /REL_ID/);
  assert.match(inspect("document.xml", "", types.replace("document.main", "wrong.main")).errors.join(), /CONTENT_TYPE/);
  assert.match(inspect("document.xml", "", "<Types/>").errors.join(), /CONTENT_TYPE/);
});

test("compatibility/capabilities.json covers all 300 groups and 3,000 unique features", () => {
  const result = validateCapabilities();
  assert.equal(result.ok, true, result.errors.join("\n"));
  assert.equal(result.featureIds.size, 3000);
  assert.deepEqual(result.summary.byProduct, {
    DOCX: 700,
    XLSX: 1300,
    PPTX: 700,
    CORE: 300,
  });
  assert.deepEqual(result.summary.byPriority, {
    P0: 670,
    P1: 1580,
    P2: 750,
  });
});

test("all 25+ Contract-First JSON specs under specs/ conform to contract.schema.json", () => {
  const result = validateContracts();
  assert.equal(result.ok, true, result.errors.join("\n"));
  assert.ok(result.contractCount >= 25, `Expected at least 25 contracts, got ${result.contractCount}`);
});

test("Golden DOCX fixture passes OPC integrity and XML contract checks (DOCX-011/031/051/061/101)", () => {
  const buf = fs.readFileSync(path.join(ROOT, "fixtures", "docx", "korean-official-doc.docx"));
  const report = inspectOoxmlPackage(buf, "docx");
  assert.equal(report.ok, true, report.errors.join("\n"));
  assert.equal(report.detectedFormat, "docx");
  assert.equal(report.danglingTargets.length, 0);
  assert.equal(report.securityFlags.hasVbaMacros, false);

  const docXml = report.readPartText("word/document.xml") ?? "";
  assert.match(docXml, /KimjungchulGothic/, "DOCX-011: expected KimjungchulGothic font");
  assert.match(docXml, /w:jc\s+w:val="center"/, "DOCX-031: expected center alignment");
  assert.match(docXml, /w:jc\s+w:val="both"/, "DOCX-031: expected justify(both) alignment");
  assert.match(docXml, /Heading1/, "DOCX-051: expected Heading1 style");
  assert.match(docXml, /w:numPr/, "DOCX-061: expected bullet numbering properties");
  assert.match(docXml, /w:tbl/, "DOCX-101: expected table XML");
  assert.match(docXml, /w:gridSpan\s+w:val="2"/, "DOCX-101: expected merged cell gridSpan");
  assert.match(docXml, /w:type="page"/, "DOCX page break expected");
  assert.ok(report.partNames.includes("word/numbering.xml"), "DOCX-061: numbering.xml part required");
});

test("Golden XLSX fixture passes OPC integrity and XML contract checks (XLSX-021/061/071/251/341/351)", () => {
  const buf = fs.readFileSync(path.join(ROOT, "fixtures", "xlsx", "budget-summary.xlsx"));
  const report = inspectOoxmlPackage(buf, "xlsx");
  assert.equal(report.ok, true, report.errors.join("\n"));
  assert.equal(report.detectedFormat, "xlsx");
  assert.equal(report.danglingTargets.length, 0);

  const sheetXml = report.readPartText("xl/worksheets/sheet1.xml") ?? "";
  const stylesXml = report.readPartText("xl/styles.xml") ?? "";
  assert.match(stylesXml, /numFmtId="3"[^>]*applyNumberFormat="1"/, "XLSX-061: expected ECMA-376 built-in #,##0 (numFmtId=3)");
  assert.match(sheetXml, /SUM\(B2:B4\)/, "XLSX-071: expected SUM formula");
  assert.match(sheetXml, /AVERAGE\(B2:B4\)/, "XLSX-071: expected AVERAGE formula");
  assert.match(sheetXml, /IF\(C2&lt;=B2/, "XLSX-071: expected IF formula");
  assert.match(sheetXml, /autoFilter\s+ref="A1:D1"/, "XLSX-251: expected autoFilter ref");
  assert.match(sheetXml, /ySplit="1"[^>]*state="frozen"|state="frozen"[^>]*ySplit="1"/, "XLSX-341: expected frozen top row pane");
  assert.match(sheetXml, /orientation="landscape"/, "XLSX-351: expected landscape orientation");
  assert.match(sheetXml, /fitToWidth="1"/, "XLSX-351: expected fitToWidth=1");
});

test("Golden PPTX fixture passes OPC integrity and XML contract checks (PPTX-001/011/051/091/221/241)", () => {
  const buf = fs.readFileSync(path.join(ROOT, "fixtures", "pptx", "worship-slides.pptx"));
  const report = inspectOoxmlPackage(buf, "pptx");
  assert.equal(report.ok, true, report.errors.join("\n"));
  assert.equal(report.detectedFormat, "pptx");
  assert.equal(report.danglingTargets.length, 0);

  const presXml = report.readPartText("ppt/presentation.xml") ?? "";
  const slide1Xml = report.readPartText("ppt/slides/slide1.xml") ?? "";
  const slide2Xml = report.readPartText("ppt/slides/slide2.xml") ?? "";
  assert.match(presXml, /p:sldSz/, "PPTX-011: expected p:sldSz");
  assert.match(slide1Xml, /KimjungchulGothic/, "PPTX-091: expected KimjungchulGothic typeface");
  assert.match(slide2Xml, /prst="roundRect"/, "PPTX-051: expected roundRect shape");
  assert.match(slide2Xml, /a:tbl/, "PPTX table XML expected");
  assert.ok(
    report.partNames.some((n) => /^ppt\/notesSlides\/notesSlide\d+\.xml$/i.test(n)),
    "PPTX-221: expected notesSlide part for Presenter View",
  );
});

test("OOXML security guards reject corrupt ZIP, path traversal, XXE DOCTYPE, dangling rels, and flag macros/OLE (CORE-001/066/067/069)", () => {
  // Corrupt ZIP (CORE-067)
  assert.throws(() => inspectOoxmlPackage(Buffer.from("not-a-zip-archive")), /INVALID_ZIP/);

  // Path traversal (CORE-067)
  const traversalZip = buildStoredZip({
    "../evil.xml": "<evil/>",
    "[Content_Types].xml": "<Types/>",
    "_rels/.rels": "<Relationships/>",
  });
  assert.throws(() => inspectOoxmlPackage(traversalZip), /ZIP_PATH_TRAVERSAL/);

  // XXE / DOCTYPE (CORE-066)
  const xxeZip = buildStoredZip({
    "[Content_Types].xml": "<Types/>",
    "_rels/.rels": "<Relationships/>",
    "word/document.xml": '<!DOCTYPE foo [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><w:document/>',
  });
  const xxeReport = inspectOoxmlPackage(xxeZip, "docx");
  assert.equal(xxeReport.ok, false);
  assert.ok(xxeReport.errors.some((e) => e.includes("XML_SECURITY")));

  // Dangling internal relationship (CORE-001)
  const danglingZip = buildStoredZip({
    "[Content_Types].xml": "<Types/>",
    "_rels/.rels": '<Relationships><Relationship Id="rId1" Type="test" Target="word/missing.xml"/></Relationships>',
    "word/document.xml": "<w:document/>",
  });
  const danglingReport = inspectOoxmlPackage(danglingZip, "docx");
  assert.equal(danglingReport.ok, false);
  assert.equal(danglingReport.danglingTargets.length, 1);

  // Macro & OLE detection (CORE-069)
  const macroZip = buildStoredZip({
    "[Content_Types].xml": "<Types/>",
    "_rels/.rels": "<Relationships/>",
    "word/document.xml": "<w:document/>",
    "word/vbaProject.bin": "dummy-vba",
    "word/embeddings/oleObject1.bin": "dummy-ole",
  });
  const macroReport = inspectOoxmlPackage(macroZip, "docx");
  assert.equal(macroReport.securityFlags.hasVbaMacros, true);
  assert.equal(macroReport.securityFlags.hasOleObjects, true);
});

test("OOXML round-trip comparator verifies real XLSX load->save preservation and catches silent part loss (CORE-092/093)", async () => {
  const original = fs.readFileSync(path.join(ROOT, "fixtures", "xlsx", "budget-summary.xlsx"));
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(original);
  const resaved = Buffer.from(await wb.xlsx.writeBuffer());

  const diff = compareOoxmlRoundTrip(original, resaved, { expectedFormat: "xlsx" });
  assert.equal(diff.ok, true, diff.errors.join("\n"));
  assert.equal(diff.removedParts.length, 0);

  // Silent part loss detection
  const beforeZip = buildStoredZip({
    "[Content_Types].xml": "<Types/>",
    "_rels/.rels": "<Relationships/>",
    "word/document.xml": "<w:document/>",
    "word/numbering.xml": "<w:numbering/>",
  });
  const afterZipDropped = buildStoredZip({
    "[Content_Types].xml": "<Types/>",
    "_rels/.rels": "<Relationships/>",
    "word/document.xml": "<w:document/>",
  });
  const lossDiff = compareOoxmlRoundTrip(beforeZip, afterZipDropped, { expectedFormat: "docx" });
  assert.equal(lossDiff.ok, false);
  assert.ok(lossDiff.errors.some((e) => e.includes("SILENT_PART_LOSS")));
});

test("Excel calculation comparator matches integer exactness, float tolerance, and formulas on golden XLSX (CORE-095)", () => {
  const xlsxBuf = fs.readFileSync(path.join(ROOT, "fixtures", "xlsx", "budget-summary.xlsx"));
  const result = compareXlsxCalculations(xlsxBuf, [
    { cell: "B5", expectedFormula: "SUM(B2:B4)", expectedValue: 6500000 },
    { cell: "C5", expectedFormula: "SUM(C2:C4)", expectedValue: 5850000 },
    { cell: "D5", expectedFormula: "AVERAGE(B2:B4)", expectedValue: 2166666.67, tolerance: 0.01 },
    { cell: "D2", expectedFormula: 'IF(C2<=B2,"정상","초과")', expectedValue: "정상" },
    { cell: "D4", expectedFormula: 'IF(C4<=B4,"정상","초과")', expectedValue: "초과" },
  ]);
  assert.equal(result.ok, true, result.failures.join("\n"));
  assert.equal(result.passed, 5);
});

test("DOCX presets generate valid header, footer, PAGE/NUMPAGES fields, and differentFirstPage (DOCX-091/097)", async () => {
  const { buildDocxPresetBytes } = await importTsModule("src/adapters/office/docxPresets.ts");
  const bytes = await buildDocxPresetBytes("official", "2026년 정기 제직회 공문", {
    includeHeaderFooter: true,
    differentFirstPage: true,
  });
  const report = inspectOoxmlPackage(bytes, "docx");
  assert.equal(report.ok, true, report.errors.join("\n"));
  const headerPart = report.partNames.find((n) => /^word\/header\d+\.xml$/i.test(n));
  const footerPart = report.partNames.find((n) => /^word\/footer\d+\.xml$/i.test(n));
  assert.ok(headerPart, "DOCX-091: expected word/header*.xml");
  assert.ok(footerPart, "DOCX-092: expected word/footer*.xml");
  const footerXml = report.readPartText(footerPart) ?? "";
  assert.match(footerXml, /PAGE/, "DOCX-097: expected PAGE field in footer");
  assert.match(footerXml, /NUMPAGES/, "DOCX-098: expected NUMPAGES field in footer");
  const docXml = report.readPartText("word/document.xml") ?? "";
  assert.match(docXml, /w:titlePg/, "DOCX-093: expected w:titlePg when differentFirstPage is true");
});

test("XLSX transform adapter supports freeze/unfreeze, autoFilter toggle, column sort, and portrait pageSetup (XLSX-251/255/344/353)", async () => {
  const { transformXlsxWorkbook } = await importTsModule("src/adapters/office/xlsxTransform.ts");
  const base = fs.readFileSync(path.join(ROOT, "fixtures", "xlsx", "budget-summary.xlsx"));

  const unfrozen = await transformXlsxWorkbook(base, { kind: "freeze", mode: "none" });
  const unfrozenReport = inspectOoxmlPackage(unfrozen, "xlsx");
  assert.equal(unfrozenReport.ok, true, unfrozenReport.errors.join("\n"));
  assert.doesNotMatch(unfrozenReport.readPartText("xl/worksheets/sheet1.xml") ?? "", /state="frozen"/);

  const noFilter = await transformXlsxWorkbook(unfrozen, { kind: "autoFilter", enabled: false });
  const noFilterReport = inspectOoxmlPackage(noFilter, "xlsx");
  assert.equal(noFilterReport.ok, true);
  assert.doesNotMatch(noFilterReport.readPartText("xl/worksheets/sheet1.xml") ?? "", /<autoFilter\b/);

  const sorted = await transformXlsxWorkbook(noFilter, { kind: "sortColumn", colIndex: 1, direction: "asc", hasHeader: true });
  const portrait = await transformXlsxWorkbook(sorted, { kind: "pageSetup", orientation: "portrait", fitToWidth: 1 });
  const portraitReport = inspectOoxmlPackage(portrait, "xlsx");
  assert.equal(portraitReport.ok, true, portraitReport.errors.join("\n"));
  assert.match(portraitReport.readPartText("xl/worksheets/sheet1.xml") ?? "", /orientation="portrait"/);
});

test("XLSX CSV import/export handles UTF-8 BOM, Korean text, and quoted commas (XLSX-371/378)", async () => {
  const { parseCsvRows, importCsvIntoXlsx, exportXlsxSheetToCsv } = await importTsModule(
    "src/adapters/office/xlsxTransform.ts",
  );
  const sampleCsv = '\uFEFF부서,메모,금액\r\n"청년부","수련회, 식비",1200000\r\n"교육부","교재비",450000';
  const rows = parseCsvRows(sampleCsv);
  assert.equal(rows.length, 3);
  assert.equal(rows[1][1], "수련회, 식비");

  const xlsxBytes = await importCsvIntoXlsx(null, sampleCsv, "결산");
  const report = inspectOoxmlPackage(xlsxBytes, "xlsx");
  assert.equal(report.ok, true, report.errors.join("\n"));

  const exportedCsv = await exportXlsxSheetToCsv(xlsxBytes, 0);
  assert.ok(exportedCsv.startsWith("\uFEFF"), "XLSX-378: UTF-8 BOM required for Korean Excel");
  const reparsed = parseCsvRows(exportedCsv);
  assert.equal(reparsed[1][1], "수련회, 식비");
  assert.equal(reparsed[1][2], "1200000");
});

test("DOCX bulletin preset supports 2-column layout (DOCX-087)", async () => {
  const { buildDocxPresetBytes } = await importTsModule("src/adapters/office/docxPresets.ts");
  const bytes = await buildDocxPresetBytes("bulletin", "주일 예배 주보", { columns: 2 });
  const report = inspectOoxmlPackage(bytes, "docx");
  assert.equal(report.ok, true, report.errors.join("\n"));
  const docXml = report.readPartText("word/document.xml") ?? "";
  assert.match(docXml, /w:cols[^>]*w:num="2"/, "DOCX-087: expected 2-column w:cols");
});

test("PPTX presets generate valid 4:3 standard and Hanabok Navy 3-slide decks (PPTX-012)", async () => {
  const { buildPptxPresetBytes } = await importTsModule("src/adapters/office/pptxPresets.ts");
  const bytes4x3 = await buildPptxPresetBytes("standard-4x3", "표준 4:3 회의 자료");
  const report4x3 = inspectOoxmlPackage(bytes4x3, "pptx");
  assert.equal(report4x3.ok, true, report4x3.errors.join("\n"));
  assert.match(report4x3.readPartText("ppt/presentation.xml") ?? "", /p:sldSz\s+cx="9144000"\s+cy="6858000"/);

  const bytesNavy = await buildPptxPresetBytes("hanabok-navy", "하나복 보고서");
  const reportNavy = inspectOoxmlPackage(bytesNavy, "pptx");
  assert.equal(reportNavy.ok, true, reportNavy.errors.join("\n"));
  const slideParts = reportNavy.partNames.filter((n) => /^ppt\/slides\/slide\d+\.xml$/i.test(n));
  assert.equal(slideParts.length, 3);
});

test("DOCX stats extracts Korean paragraph, word, and char counts (DOCX-246/247)", async () => {
  const { computeDocxTextStats } = await importTsModule("src/adapters/office/docxStats.ts");
  const docxBuf = fs.readFileSync(path.join(ROOT, "fixtures", "docx", "korean-official-doc.docx"));
  const stats = await computeDocxTextStats(new Uint8Array(docxBuf));
  assert.ok(stats.paragraphs >= 5, `Expected >=5 paragraphs, got ${stats.paragraphs}`);
  assert.ok(stats.words >= 20, `Expected >=20 words, got ${stats.words}`);
  assert.ok(stats.charsWithSpaces > stats.charsWithoutSpaces);
  assert.ok(stats.charsWithoutSpaces > 50);
});

test("XLSX transform removes duplicate rows and applies conditional formatting rules (XLSX-270/281)", async () => {
  const { importCsvIntoXlsx, transformXlsxWorkbook, exportXlsxSheetToCsv, parseCsvRows } =
    await importTsModule("src/adapters/office/xlsxTransform.ts");
  const dupCsv = "부서,금액\n선교부,100\n교육부,-50\n선교부,200\n봉사부,300";
  const initial = await importCsvIntoXlsx(null, dupCsv, "중복테스트");

  const deduped = await transformXlsxWorkbook(initial, { kind: "removeDuplicates", colIndex: 1, hasHeader: true });
  const rows = parseCsvRows(await exportXlsxSheetToCsv(deduped, 0));
  assert.equal(rows.length, 4, "Header + 3 unique departments expected");
  assert.equal(rows[1][0], "선교부");
  assert.equal(rows[2][0], "교육부");
  assert.equal(rows[3][0], "봉사부");

  const highlighted = await transformXlsxWorkbook(deduped, {
    kind: "conditionalHighlight",
    rule: "negativeOrExcess",
  });
  const report = inspectOoxmlPackage(highlighted, "xlsx");
  assert.equal(report.ok, true, report.errors.join("\n"));
  const sheetXml = report.readPartText("xl/worksheets/sheet1.xml") ?? "";
  assert.match(sheetXml, /<conditionalFormatting\b/, "XLSX-281: expected conditionalFormatting XML");
  assert.match(sheetXml, /operator="lessThan"/, "XLSX-281: expected lessThan rule");
});

test("XLSX transform duplicates worksheet and applies dropdown dataValidation (XLSX-025/271)", async () => {
  const { transformXlsxWorkbook } = await importTsModule("src/adapters/office/xlsxTransform.ts");
  const base = fs.readFileSync(path.join(ROOT, "fixtures", "xlsx", "budget-summary.xlsx"));

  const duped = await transformXlsxWorkbook(base, { kind: "duplicateSheet" });
  const dupReport = inspectOoxmlPackage(duped, "xlsx");
  assert.equal(dupReport.ok, true, dupReport.errors.join("\n"));
  const sheets = dupReport.partNames.filter((n) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(n));
  assert.equal(sheets.length, 2, "XLSX-025: expected 2 worksheets after duplication");

  const validated = await transformXlsxWorkbook(duped, {
    kind: "dataValidationList",
    colIndex: 4,
    options: ["정상", "보류", "초과", "완료"],
    hasHeader: true,
  });
  const valReport = inspectOoxmlPackage(validated, "xlsx");
  assert.equal(valReport.ok, true, valReport.errors.join("\n"));
  assert.match(valReport.readPartText("xl/worksheets/sheet1.xml") ?? "", /dataValidation[^>]*type="list"/);
});

test("PPTX outline extracts Korean titles and texts for search/outline view (PPTX-249/250)", async () => {
  const { extractPptxOutline } = await importTsModule("src/adapters/office/pptxOutline.ts");
  const pptxBuf = fs.readFileSync(path.join(ROOT, "fixtures", "pptx", "worship-slides.pptx"));
  const outline = await extractPptxOutline(new Uint8Array(pptxBuf));
  assert.equal(outline.length, 2);
  assert.match(outline[0].title, /하나복오피스 프레젠테이션/);
  assert.ok(outline[1].texts.some((t) => t.includes("도형 및 표")));
});

test("DOCX Markdown exporter converts headings and bullet items cleanly", async () => {
  const { exportDocxToMarkdown } = await importTsModule("src/adapters/office/docxStats.ts");
  const docxBuf = fs.readFileSync(path.join(ROOT, "fixtures", "docx", "korean-official-doc.docx"));
  const md = await exportDocxToMarkdown(new Uint8Array(docxBuf));
  assert.match(md, /^# 하나복오피스 공문서 호환성 기준 문서/m);
  assert.match(md, /^- 항목 1:/m);
});

test("XLSX transform sets printTitleRows and toggles sheetProtection (XLSX-358/363)", async () => {
  const { transformXlsxWorkbook } = await importTsModule("src/adapters/office/xlsxTransform.ts");
  const base = fs.readFileSync(path.join(ROOT, "fixtures", "xlsx", "budget-summary.xlsx"));

  const withTitles = await transformXlsxWorkbook(base, { kind: "printTitleRows", rows: "1:1" });
  const titleReport = inspectOoxmlPackage(withTitles, "xlsx");
  assert.equal(titleReport.ok, true, titleReport.errors.join("\n"));
  assert.match(titleReport.readPartText("xl/workbook.xml") ?? "", /_xlnm\.Print_Titles/);

  const locked = await transformXlsxWorkbook(withTitles, { kind: "sheetProtection", protected: true });
  const lockedReport = inspectOoxmlPackage(locked, "xlsx");
  assert.equal(lockedReport.ok, true, lockedReport.errors.join("\n"));
  assert.match(lockedReport.readPartText("xl/worksheets/sheet1.xml") ?? "", /<sheetProtection\b/);

  const unlocked = await transformXlsxWorkbook(locked, { kind: "sheetProtection", protected: false });
  const unlockedReport = inspectOoxmlPackage(unlocked, "xlsx");
  assert.equal(unlockedReport.ok, true);
  assert.doesNotMatch(unlockedReport.readPartText("xl/worksheets/sheet1.xml") ?? "", /<sheetProtection\b/);
});

test("PPTX speaker script combines slides and notesSlides (PPTX-235)", async () => {
  const { exportPptxOutlineScript } = await importTsModule("src/adapters/office/pptxOutline.ts");
  const pptxBuf = fs.readFileSync(path.join(ROOT, "fixtures", "pptx", "worship-slides.pptx"));
  const script = await exportPptxOutlineScript(new Uint8Array(pptxBuf));
  assert.match(script, /## 슬라이드 1:/);
  assert.match(script, /> 발표자 노트:.*환영 인사/);
});

test("DOCX plain text exporter extracts clean Korean text", async () => {
  const { exportDocxToPlainText } = await importTsModule("src/adapters/office/docxStats.ts");
  const docxBuf = fs.readFileSync(path.join(ROOT, "fixtures", "docx", "korean-official-doc.docx"));
  const txt = await exportDocxToPlainText(new Uint8Array(docxBuf));
  assert.match(txt, /하나복오피스 공문서 호환성 기준 문서/);
  assert.match(txt, /2페이지: 쪽 나누기 이후 본문/);
});

test("XLSX transform parses TSV, trims whitespace, and removes empty rows (XLSX-372/376/377)", async () => {
  const { parseCsvRows, importCsvIntoXlsx, transformXlsxWorkbook, exportXlsxSheetToCsv } =
    await importTsModule("src/adapters/office/xlsxTransform.ts");
  const tsv = "부서\t비고\n  선교부  \t  정기   보고  \n\t\n교육부\t정상";
  const parsed = parseCsvRows(tsv);
  assert.equal(parsed.length, 4);
  assert.equal(parsed[0][0], "부서");

  const wbBytes = await importCsvIntoXlsx(null, tsv, "TSV시트");
  const trimmed = await transformXlsxWorkbook(wbBytes, { kind: "trimWhitespace" });
  const cleaned = await transformXlsxWorkbook(trimmed, { kind: "removeEmptyRows" });
  const finalRows = parseCsvRows(await exportXlsxSheetToCsv(cleaned, 0));
  assert.equal(finalRows.length, 3, "Empty row should be removed");
  assert.equal(finalRows[1][0], "선교부");
  assert.equal(finalRows[1][1], "정기 보고");
});

test("DOCX heading outline extractor finds Heading1 titles (DOCX-166)", async () => {
  const { extractDocxHeadings } = await importTsModule("src/adapters/office/docxStats.ts");
  const docxBuf = fs.readFileSync(path.join(ROOT, "fixtures", "docx", "korean-official-doc.docx"));
  const headings = await extractDocxHeadings(new Uint8Array(docxBuf));
  assert.ok(headings.length >= 1);
  assert.equal(headings[0].level, 1);
  assert.match(headings[0].text, /하나복오피스 공문서 호환성 기준 문서/);
});

test("Release gate passes all 12 required compatibility checks (CORE-100)", async () => {
  const gate = await runReleaseGate(ROOT);
  assert.equal(gate.passed, true, gate.checks.filter((c) => !c.ok).map((c) => `${c.id}: ${c.detail}`).join("\n"));
  assert.equal(gate.checks.length, 12);
});

test("XLSX transform appends auto SUM row and extracts chart preview data (XLSX-101/291)", async () => {
  const { importCsvIntoXlsx, transformXlsxWorkbook, extractXlsxChartData } =
    await importTsModule("src/adapters/office/xlsxTransform.ts");
  const csv = "부서,예산\n선교부,300\n교육부,200\n봉사부,150";
  const initial = await importCsvIntoXlsx(null, csv, "예산");
  const withSum = await transformXlsxWorkbook(initial, { kind: "appendSummaryRow" });
  const rep = inspectOoxmlPackage(withSum, "xlsx");
  assert.equal(rep.ok, true, rep.errors.join("\n"));
  assert.match(rep.readPartText("xl/worksheets/sheet1.xml") ?? "", /SUM\(B2:B4\)/);

  const chart = await extractXlsxChartData(withSum, 0);
  assert.equal(chart.seriesName, "예산");
  assert.equal(chart.points.length, 3, "Summary row '합계' should be excluded from chart bars");
  assert.equal(chart.points[0].value, 300);
});

test("PPTX parseSlideRange parses single pages, ranges, and clamps bounds (PPTX-242)", async () => {
  const { parseSlideRange } = await importTsModule("src/adapters/office/pptxOutline.ts");
  assert.deepEqual(parseSlideRange("", 4), [0, 1, 2, 3]);
  assert.deepEqual(parseSlideRange("1-3, 5", 5), [0, 1, 2, 4]);
  assert.deepEqual(parseSlideRange("3-1, 99, abc", 4), [0, 1, 2]);
});

test("DOCX diffDocxPlainText identifies added, removed, and unchanged lines (DOCX-250)", async () => {
  const { diffDocxPlainText } = await importTsModule("src/adapters/office/docxStats.ts");
  const diff = diffDocxPlainText("제목\n기존 본문\n마무리", "제목\n수정된 본문\n추가 항목\n마무리");
  assert.equal(diff.unchangedCount, 2);
  assert.equal(diff.removedCount, 1);
  assert.equal(diff.addedCount, 2);
});

test("XLSX transform auto-fits Korean column widths and unhides rows/columns (XLSX-018/019)", async () => {
  const { transformXlsxWorkbook } = await importTsModule("src/adapters/office/xlsxTransform.ts");
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("자동맞춤");
  ws.addRow(["긴 한글 부서명 헤더 테스트입니다", "금액"]);
  const r2 = ws.addRow(["선교부", 100000]);
  r2.hidden = true;
  ws.getColumn(2).hidden = true;
  const buf = new Uint8Array(await wb.xlsx.writeBuffer());

  const fitted = await transformXlsxWorkbook(buf, { kind: "autoFitColumns" });
  const unhidden = await transformXlsxWorkbook(fitted, { kind: "unhideAllRowsAndColumns" });
  const rep = inspectOoxmlPackage(unhidden, "xlsx");
  assert.equal(rep.ok, true, rep.errors.join("\n"));
  const xml = rep.readPartText("xl/worksheets/sheet1.xml") ?? "";
  assert.match(xml, /<cols>/, "XLSX-018: expected <cols> element with computed widths");
  assert.doesNotMatch(xml, /hidden="1"/, "XLSX-019: expected hidden rows and columns restored");
});

test("PPTX alt-text auditor detects images missing descr attribute (PPTX-248)", async () => {
  const { auditPptxAltText } = await importTsModule("src/adapters/office/pptxOutline.ts");
  const syntheticPptx = buildStoredZip({
    "[Content_Types].xml": "<Types/>",
    "_rels/.rels": "<Relationships/>",
    "ppt/slides/slide1.xml":
      '<p:sld><p:cSld><p:spTree>' +
      '<p:pic><p:nvPicPr><p:cNvPr id="2" name="Picture 1" descr="하나복 로고"/></p:nvPicPr></p:pic>' +
      '<p:pic><p:nvPicPr><p:cNvPr id="3" name="Picture 2"/></p:nvPicPr></p:pic>' +
      "</p:spTree></p:cSld></p:sld>",
  });
  const audit = await auditPptxAltText(new Uint8Array(syntheticPptx));
  assert.equal(audit.totalImages, 2);
  assert.equal(audit.missingAltCount, 1);
  assert.equal(audit.issues[0].slideNumber, 1);
  assert.equal(audit.issues[0].name, "Picture 2");
});

test("XLSX transform supports multi-key sort and gridlines toggle (XLSX-253/347)", async () => {
  const { importCsvIntoXlsx, transformXlsxWorkbook, exportXlsxSheetToCsv, parseCsvRows } =
    await importTsModule("src/adapters/office/xlsxTransform.ts");
  const csv = "부서,금액\n선교부,100\n교육부,300\n선교부,500\n교육부,100";
  const initial = await importCsvIntoXlsx(null, csv, "다중정렬");
  const sorted = await transformXlsxWorkbook(initial, {
    kind: "sortMultiColumn",
    primaryCol: 1,
    primaryDir: "asc",
    secondaryCol: 2,
    secondaryDir: "desc",
    hasHeader: true,
  });
  const rows = parseCsvRows(await exportXlsxSheetToCsv(sorted, 0));
  assert.equal(rows[1][0], "교육부");
  assert.equal(rows[1][1], "300");
  assert.equal(rows[2][0], "교육부");
  assert.equal(rows[2][1], "100");
  assert.equal(rows[3][0], "선교부");
  assert.equal(rows[3][1], "500");

  const noGrid = await transformXlsxWorkbook(sorted, { kind: "toggleGridLines", show: false });
  const rep = inspectOoxmlPackage(noGrid, "xlsx");
  assert.equal(rep.ok, true, rep.errors.join("\n"));
  assert.match(rep.readPartText("xl/worksheets/sheet1.xml") ?? "", /showGridLines="0"/);
});

test("DOCX structure auditor counts tables, hyperlinks, and missing image alt text (DOCX-147/151)", async () => {
  const { auditDocxStructure } = await importTsModule("src/adapters/office/docxStats.ts");
  const golden = fs.readFileSync(path.join(ROOT, "fixtures", "docx", "korean-official-doc.docx"));
  const goldenAudit = await auditDocxStructure(new Uint8Array(golden));
  assert.equal(goldenAudit.tableCount, 1);

  const syntheticDocx = buildStoredZip({
    "[Content_Types].xml": "<Types/>",
    "_rels/.rels": "<Relationships/>",
    "word/document.xml":
      '<w:document><w:body><w:hyperlink r:id="rId1"/>' +
      '<w:drawing><wp:inline><wp:docPr id="1" name="img1" descr="설명 있음"/></wp:inline></w:drawing>' +
      '<w:drawing><wp:inline><wp:docPr id="2" name="img2"/></wp:inline></w:drawing>' +
      "</w:body></w:document>",
  });
  const synAudit = await auditDocxStructure(new Uint8Array(syntheticDocx));
  assert.equal(synAudit.hyperlinkCount, 1);
  assert.equal(synAudit.imageCount, 2);
  assert.equal(synAudit.missingAltTextCount, 1);
});

test("XLSX transform creates group summary sheet with SUMIF/COUNTIF/AVERAGEIF and sets tabColor (XLSX-029/121/386)", async () => {
  const { importCsvIntoXlsx, transformXlsxWorkbook } = await importTsModule(
    "src/adapters/office/xlsxTransform.ts",
  );
  const csv = "부서,지출\n선교부,300000\n교육부,200000\n선교부,500000";
  const initial = await importCsvIntoXlsx(null, csv, "지출내역");
  const colored = await transformXlsxWorkbook(initial, { kind: "sheetTabColor", argb: "FF1B3C73" });
  const summarized = await transformXlsxWorkbook(colored, { kind: "createGroupSummarySheet", groupCol: 1 });

  const rep = inspectOoxmlPackage(summarized, "xlsx");
  assert.equal(rep.ok, true, rep.errors.join("\n"));
  assert.match(rep.readPartText("xl/worksheets/sheet1.xml") ?? "", /tabColor\s+rgb="FF1B3C73"/);

  const summaryXml = rep.readPartText("xl/worksheets/sheet2.xml") ?? "";
  assert.match(summaryXml, /COUNTIF\(/);
  assert.match(summaryXml, /SUMIF\(/);
  assert.match(summaryXml, /AVERAGEIF\(/);

  const calc = compareXlsxCalculations(
    summarized,
    [
      { cell: "B2", expectedValue: 2 },
      { cell: "C2", expectedValue: 800000 },
      { cell: "B3", expectedValue: 1 },
      { cell: "C3", expectedValue: 200000 },
      { cell: "C4", expectedValue: 1000000 },
    ],
    "xl/worksheets/sheet2.xml",
  );
  assert.equal(calc.ok, true, calc.failures.join("\n"));
});

test("XLSX transform defines named range and attaches cell comment note (XLSX-080/100/391)", async () => {
  const { transformXlsxWorkbook } = await importTsModule("src/adapters/office/xlsxTransform.ts");
  const base = fs.readFileSync(path.join(ROOT, "fixtures", "xlsx", "budget-summary.xlsx"));
  const named = await transformXlsxWorkbook(base, { kind: "defineNamedRange", name: "총예산범위" });
  const noted = await transformXlsxWorkbook(named, {
    kind: "setCellNote",
    cellRef: "B2",
    note: "제직회 승인 예산 기준",
  });
  const rep = inspectOoxmlPackage(noted, "xlsx");
  assert.equal(rep.ok, true, rep.errors.join("\n"));
  assert.match(rep.readPartText("xl/workbook.xml") ?? "", /definedName[^>]*name="총예산범위"/);
  const commentPart = rep.partNames.find((n) => /^xl\/comments\d+\.xml$/i.test(n));
  assert.ok(commentPart, "XLSX-391: expected xl/comments*.xml part");
  assert.match(rep.readPartText(commentPart) ?? "", /제직회 승인 예산 기준/);
});

test("PPTX deck stats computes slide count, words, and estimated minutes (PPTX-231)", async () => {
  const { computePptxDeckStats } = await importTsModule("src/adapters/office/pptxOutline.ts");
  const pptxBuf = fs.readFileSync(path.join(ROOT, "fixtures", "pptx", "worship-slides.pptx"));
  const stats = await computePptxDeckStats(new Uint8Array(pptxBuf));
  assert.equal(stats.slideCount, 2);
  assert.ok(stats.totalWords >= 5);
  assert.ok(stats.estimatedMinutes >= 2);
  assert.equal(stats.aspectLabel, "16:9");
});

test("DOCX structure auditor detects bookmarks and multi-column sections (DOCX-087/151)", async () => {
  const { auditDocxStructure } = await importTsModule("src/adapters/office/docxStats.ts");
  const syntheticDocx = buildStoredZip({
    "[Content_Types].xml": "<Types/>",
    "_rels/.rels": "<Relationships/>",
    "word/document.xml":
      '<w:document><w:body><w:p><w:bookmarkStart w:id="0" w:name="sec1"/><w:hyperlink r:id="rId1"/></w:p>' +
      '<w:sectPr><w:cols w:num="2" w:space="720"/></w:sectPr></w:body></w:document>',
  });
  const audit = await auditDocxStructure(new Uint8Array(syntheticDocx));
  assert.equal(audit.hyperlinkCount, 1);
  assert.equal(audit.bookmarkCount, 1);
  assert.equal(audit.columnCount, 2);
});

test("XLSX transform appends logical IF/AND/IFERROR status column and VLOOKUP/INDEX-MATCH lookup row matching oracle (XLSX-111/131)", async () => {
  const { importCsvIntoXlsx, transformXlsxWorkbook } = await importTsModule(
    "src/adapters/office/xlsxTransform.ts",
  );
  const csv = "부서,지출\n선교부,150000\n교육부,80000";
  const initial = await importCsvIntoXlsx(null, csv, "예산판정");
  const withStatus = await transformXlsxWorkbook(initial, {
    kind: "appendStatusFormulaColumn",
    valueCol: 2,
    threshold: 100000,
  });
  const withLookup = await transformXlsxWorkbook(withStatus, {
    kind: "appendLookupFormulaRow",
    keyCol: 1,
    valueCol: 2,
    lookupKey: "선교부",
  });

  const rep = inspectOoxmlPackage(withLookup, "xlsx");
  assert.equal(rep.ok, true, rep.errors.join("\n"));
  const xml = rep.readPartText("xl/worksheets/sheet1.xml") ?? "";
  assert.match(xml, /IFERROR\(IF\(AND\(ISNUMBER\(B2\),B2&gt;=100000\)/);
  assert.match(xml, /VLOOKUP\(&quot;선교부&quot;/);
  assert.match(xml, /INDEX\(B2:B3,MATCH\(&quot;선교부&quot;/);

  const calc = compareXlsxCalculations(withLookup, [
    { cell: "C2", expectedValue: "기준초과" },
    { cell: "C3", expectedValue: "정상" },
    { cell: "B4", expectedValue: 150000 },
    { cell: "C4", expectedValue: 150000 },
  ]);
  assert.equal(calc.ok, true, calc.failures.join("\n"));
});

test("PPTX dimension extractor distinguishes 16:9 and 4:3 decks (PPTX-012/013)", async () => {
  const { buildPptxPresetBytes } = await importTsModule("src/adapters/office/pptxPresets.ts");
  const { extractPptxSlideDimensions } = await importTsModule("src/adapters/office/pptxOutline.ts");
  const deck43 = await buildPptxPresetBytes("standard-4x3", "교육 세미나");
  const dims43 = await extractPptxSlideDimensions(deck43);
  assert.equal(dims43.aspectLabel, "4:3");

  const deck169 = await buildPptxPresetBytes("worship-sermon", "주일 예배");
  const dims169 = await extractPptxSlideDimensions(deck169);
  assert.equal(dims169.aspectLabel, "16:9");
});

test("DOCX presets serialize landscape orientation and narrow page margins (DOCX-071)", async () => {
  const { buildDocxPresetBytes } = await importTsModule("src/adapters/office/docxPresets.ts");
  const bytes = await buildDocxPresetBytes("report", "가로 보고서", {
    orientation: "landscape",
    margins: "narrow",
  });
  const rep = inspectOoxmlPackage(bytes, "docx");
  assert.equal(rep.ok, true, rep.errors.join("\n"));
  const xml = rep.readPartText("word/document.xml") ?? "";
  assert.match(xml, /w:orient="landscape"/);
  assert.match(xml, /w:pgMar[^>]*w:top="720"/);
});

test("XLSX transform appends ROUND/AVERAGE/MEDIAN/MIN/MAX stats summary block matching oracle (XLSX-181/201)", async () => {
  const { importCsvIntoXlsx, transformXlsxWorkbook } = await importTsModule(
    "src/adapters/office/xlsxTransform.ts",
  );
  const csv = "항목,금액\nA,10\nB,20\nC,35\nD,40";
  const initial = await importCsvIntoXlsx(null, csv, "통계");
  const withStats = await transformXlsxWorkbook(initial, { kind: "appendStatsSummaryBlock", valueCol: 2 });
  const rep = inspectOoxmlPackage(withStats, "xlsx");
  assert.equal(rep.ok, true, rep.errors.join("\n"));
  const xml = rep.readPartText("xl/worksheets/sheet1.xml") ?? "";
  assert.match(xml, /ROUND\(AVERAGE\(B2:B5\),1\)/);
  assert.match(xml, /MEDIAN\(B2:B5\)/);

  const calc = compareXlsxCalculations(withStats, [
    { cell: "B6", expectedValue: 105 },
    { cell: "B7", expectedValue: 26.3, tolerance: 0.01 },
    { cell: "B8", expectedValue: 27.5, tolerance: 0.01 },
    { cell: "B9", expectedValue: 10 },
    { cell: "B10", expectedValue: 40 },
  ]);
  assert.equal(calc.ok, true, calc.failures.join("\n"));
});

test("PPTX theme summary extracts Hanabok Navy background and KimjungchulGothic font (PPTX-111)", async () => {
  const { buildPptxPresetBytes } = await importTsModule("src/adapters/office/pptxPresets.ts");
  const { extractPptxThemeSummary } = await importTsModule("src/adapters/office/pptxOutline.ts");
  const deck = await buildPptxPresetBytes("hanabok-navy", "하나복 보고서");
  const theme = await extractPptxThemeSummary(deck);
  assert.ok(theme.backgroundColors.includes("#1B3C73"), `expected #1B3C73 in ${JSON.stringify(theme.backgroundColors)}`);
  assert.ok(theme.fonts.includes("KimjungchulGothic"), `expected KimjungchulGothic in ${JSON.stringify(theme.fonts)}`);
});

test("DOCX report preset emits Heading1/Heading2 styles and structured table (DOCX-051/101)", async () => {
  const { buildDocxPresetBytes } = await importTsModule("src/adapters/office/docxPresets.ts");
  const { extractDocxHeadings, auditDocxStructure } = await importTsModule("src/adapters/office/docxStats.ts");
  const bytes = await buildDocxPresetBytes("report", "주간 사역 보고서");
  const headings = await extractDocxHeadings(bytes);
  assert.ok(headings.some((h) => h.level === 1 && h.text.includes("주간 사역 보고서")));
  assert.ok(headings.some((h) => h.level === 2 && h.text.includes("금주 사역 실적")));
  const audit = await auditDocxStructure(bytes);
  assert.equal(audit.tableCount, 1);
});

test("XLSX transform appends text-normalized (LEFT/TRIM/LEN/ISBLANK) and DATE/YEAR/MONTH rows matching oracle (XLSX-141/161/211)", async () => {
  const { importCsvIntoXlsx, transformXlsxWorkbook } = await importTsModule(
    "src/adapters/office/xlsxTransform.ts",
  );
  const csv = "부서,금액\n  청년부사역  ,100\n,200";
  const initial = await importCsvIntoXlsx(null, csv, "메타");
  const withText = await transformXlsxWorkbook(initial, { kind: "appendTextNormalizedColumn", sourceCol: 1 });
  const withDate = await transformXlsxWorkbook(withText, { kind: "appendDateAuditRow", dateIso: "2026-12-27" });
  const rep = inspectOoxmlPackage(withDate, "xlsx");
  assert.equal(rep.ok, true, rep.errors.join("\n"));
  const xml = rep.readPartText("xl/worksheets/sheet1.xml") ?? "";
  assert.match(xml, /ISBLANK\(A2\)/);
  assert.match(xml, /LEFT\(TRIM\(A2\),4\)/);
  assert.match(xml, /DATE\(2026,12,27\)/);

  const calc = compareXlsxCalculations(withDate, [
    { cell: "C2", expectedValue: "청년부사-5" },
    { cell: "C4", expectedValue: 2026 },
    { cell: "D4", expectedValue: 12 },
  ]);
  assert.equal(calc.ok, true, calc.failures.join("\n"));
});

test("DOCX bulletin preset emits OOXML bullet list (<w:numPr>) and Markdown list items (DOCX-061)", async () => {
  const { buildDocxPresetBytes } = await importTsModule("src/adapters/office/docxPresets.ts");
  const { exportDocxToMarkdown } = await importTsModule("src/adapters/office/docxStats.ts");
  const bytes = await buildDocxPresetBytes("bulletin", "주일 예배 주보");
  const rep = inspectOoxmlPackage(bytes, "docx");
  assert.equal(rep.ok, true, rep.errors.join("\n"));
  assert.match(rep.readPartText("word/document.xml") ?? "", /<w:numPr>/);
  const md = await exportDocxToMarkdown(bytes);
  assert.match(md, /^- 주일 오후 모임 및 부서 안내$/m);
});

test("XLSX transform appends TEXTJOIN/SUBSTITUTE, NETWORKDAYS/EDATE, and PMT formulas matching oracle (XLSX-151/171/231)", async () => {
  const { importCsvIntoXlsx, transformXlsxWorkbook } = await importTsModule(
    "src/adapters/office/xlsxTransform.ts",
  );
  const csv = "부서,담당자\n선교부,김은혜";
  const initial = await importCsvIntoXlsx(null, csv, "확장수식");
  const withJoin = await transformXlsxWorkbook(initial, { kind: "appendJoinedTagColumn", colA: 1, colB: 2 });
  const withWork = await transformXlsxWorkbook(withJoin, {
    kind: "appendWorkdayScheduleRow",
    startIso: "2026-12-01",
    endIso: "2026-12-11",
  });
  const withPmt = await transformXlsxWorkbook(withWork, {
    kind: "appendLoanPmtSummary",
    principal: 12000000,
    annualRate: 0.06,
    months: 12,
  });

  const rep = inspectOoxmlPackage(withPmt, "xlsx");
  assert.equal(rep.ok, true, rep.errors.join("\n"));
  const xml = rep.readPartText("xl/worksheets/sheet1.xml") ?? "";
  assert.match(xml, /SUBSTITUTE\(TEXTJOIN\(/);
  assert.match(xml, /NETWORKDAYS\(DATE\(2026,12,1\),DATE\(2026,12,11\)\)/);
  assert.match(xml, /ROUND\(PMT\(0\.06\/12,12,-12000000\),0\)/);

  const calc = compareXlsxCalculations(withPmt, [
    { cell: "C2", expectedValue: "선교부 · 김은혜" },
    { cell: "C3", expectedValue: 9 },
    { cell: "B4", expectedValue: 1032797 },
  ]);
  assert.equal(calc.ok, true, calc.failures.join("\n"));
});

test("PPTX slideshow timer formatter and jump-target resolver handle boundaries (PPTX-221/CORE-021)", async () => {
  const { formatSlideshowTimer, resolveSlideshowTargetIndex } = await importTsModule(
    "src/adapters/office/pptxOutline.ts",
  );
  assert.equal(formatSlideshowTimer(0), "00:00");
  assert.equal(formatSlideshowTimer(125), "02:05");
  assert.equal(formatSlideshowTimer(3661), "1:01:01");

  assert.equal(resolveSlideshowTargetIndex("3", 10, 0), 2);
  assert.equal(resolveSlideshowTargetIndex("99", 10, 0), 9);
  assert.equal(resolveSlideshowTargetIndex("abc", 10, 4), 4);
});

test("DOCX official preset serializes KimjungchulGothic run font, bold, center alignment, and paragraph spacing (DOCX-011/031)", async () => {
  const { buildDocxPresetBytes } = await importTsModule("src/adapters/office/docxPresets.ts");
  const bytes = await buildDocxPresetBytes("official", "정기 제직회 공문");
  const rep = inspectOoxmlPackage(bytes, "docx");
  assert.equal(rep.ok, true, rep.errors.join("\n"));
  const xml = rep.readPartText("word/document.xml") ?? "";
  assert.match(xml, /KimjungchulGothic/);
  assert.match(xml, /<w:b\b/);
  assert.match(xml, /<w:jc\s+w:val="center"/);
  assert.match(xml, /<w:spacing\b/);
});

test("XLSX round-trips 5 cell data types, applies report table style, and sets row outlineLevel (XLSX-031/051/061/381)", async () => {
  const { transformXlsxWorkbook } = await importTsModule("src/adapters/office/xlsxTransform.ts");
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("타입검증");
  ws.addRow(["항목", "금액", "승인", "기준일", "비고"]);
  ws.addRow(["선교부", 500000, true, new Date(Date.UTC(2026, 11, 27)), { formula: "B2*2", result: 1000000 }]);
  ws.addRow(["교육부", 300000, false, new Date(Date.UTC(2026, 11, 28)), { formula: "B3*2", result: 600000 }]);
  ws.getRow(2).getCell(4).numFmt = "yyyy-mm-dd";
  const base = new Uint8Array(await wb.xlsx.writeBuffer());

  const styled = await transformXlsxWorkbook(base, { kind: "applyReportTableStyle" });
  const grouped = await transformXlsxWorkbook(styled, { kind: "groupDetailRows", startRow: 2, endRow: 3 });

  const rep = inspectOoxmlPackage(grouped, "xlsx");
  assert.equal(rep.ok, true, rep.errors.join("\n"));
  const sheetXml = rep.readPartText("xl/worksheets/sheet1.xml") ?? "";
  const stylesXml = rep.readPartText("xl/styles.xml") ?? "";
  assert.match(sheetXml, /outlineLevel="1"/);
  assert.match(stylesXml, /FF1B3C73/);
  assert.match(stylesXml, /wrapText="1"/);
  assert.match(stylesXml, /yyyy-mm-dd/);

  const calc = compareXlsxCalculations(grouped, [
    { cell: "B2", expectedValue: 500000 },
    { cell: "C2", expectedValue: true },
    { cell: "E2", expectedValue: 1000000 },
    { cell: "C3", expectedValue: false },
    { cell: "E3", expectedValue: 600000 },
  ]);
  assert.equal(calc.ok, true, calc.failures.join("\n"));
});

test("PPTX multi-slide preset emits 3 slides with bold KimjungchulGothic run formatting (PPTX-001/091)", async () => {
  const { buildPptxPresetBytes } = await importTsModule("src/adapters/office/pptxPresets.ts");
  const deck = await buildPptxPresetBytes("hanabok-navy", "2027 사역 계획");
  const rep = inspectOoxmlPackage(deck, "pptx");
  assert.equal(rep.ok, true, rep.errors.join("\n"));
  assert.ok(rep.partNames.includes("ppt/slides/slide1.xml"));
  assert.ok(rep.partNames.includes("ppt/slides/slide2.xml"));
  assert.ok(rep.partNames.includes("ppt/slides/slide3.xml"));
  const s1 = rep.readPartText("ppt/slides/slide1.xml") ?? "";
  assert.match(s1, /KimjungchulGothic/);
  assert.match(s1, /\bb="1"/);
});

test("DOCX bulletin table serializes cell widths, shading, cantSplit, and tblHeader (DOCX-111/121)", async () => {
  const { buildDocxPresetBytes } = await importTsModule("src/adapters/office/docxPresets.ts");
  const bytes = await buildDocxPresetBytes("bulletin", "주일 예배 주보");
  const rep = inspectOoxmlPackage(bytes, "docx");
  assert.equal(rep.ok, true, rep.errors.join("\n"));
  const xml = rep.readPartText("word/document.xml") ?? "";
  assert.match(xml, /<w:tcW\b/);
  assert.match(xml, /<w:cantSplit\b/);
  assert.match(xml, /<w:tblHeader\b/);
  assert.match(xml, /<w:shd\b[^>]*w:fill="1B3C73"/);
});

test("XLSX verifies chained formulas, ABS variance check column, and font/fill styles (XLSX-041/081/191)", async () => {
  const { transformXlsxWorkbook } = await importTsModule("src/adapters/office/xlsxTransform.ts");
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("예산대비실적");
  ws.addRow(["부서", "예산", "실적", "부가세", "총계"]);
  ws.addRow([
    "선교부",
    500000,
    420000,
    { formula: "C2*0.1", result: 42000 },
    { formula: "C2+D2", result: 462000 },
  ]);
  const base = new Uint8Array(await wb.xlsx.writeBuffer());
  const withVar = await transformXlsxWorkbook(base, {
    kind: "appendVarianceCheckColumn",
    budgetCol: 2,
    actualCol: 3,
  });
  const styled = await transformXlsxWorkbook(withVar, { kind: "applyReportTableStyle" });
  const rep = inspectOoxmlPackage(styled, "xlsx");
  assert.equal(rep.ok, true, rep.errors.join("\n"));
  assert.match(rep.readPartText("xl/worksheets/sheet1.xml") ?? "", /ABS\(C2-B2\)/);
  assert.match(rep.readPartText("xl/styles.xml") ?? "", /KimjungchulGothic/);

  const calc = compareXlsxCalculations(styled, [
    { cell: "D2", expectedValue: 42000 },
    { cell: "E2", expectedValue: 462000 },
    { cell: "F2", expectedValue: 80000 },
  ]);
  assert.equal(calc.ok, true, calc.failures.join("\n"));
});

test("PPTX serializes text boxes (p:txBody) and paragraph alignment (a:pPr algn) (PPTX-081/101)", async () => {
  const { buildPptxPresetBytes } = await importTsModule("src/adapters/office/pptxPresets.ts");
  const deck = await buildPptxPresetBytes("worship-sermon", "주일 예배");
  const rep = inspectOoxmlPackage(deck, "pptx");
  assert.equal(rep.ok, true, rep.errors.join("\n"));
  const s1 = rep.readPartText("ppt/slides/slide1.xml") ?? "";
  assert.match(s1, /<p:txBody>/);
  assert.match(s1, /<a:pPr\b[^>]*\balgn="ctr"/);
});

test("DOCX audits comments, tracked changes, UTF-8 body text, and dynamic PAGE/NUMPAGES fields (DOCX-001/181/191/201)", async () => {
  const { buildDocxPresetBytes } = await importTsModule("src/adapters/office/docxPresets.ts");
  const { auditDocxStructure, exportDocxToPlainText } = await importTsModule("src/adapters/office/docxStats.ts");

  const official = await buildDocxPresetBytes("official", "정기 제직회 공문");
  const rep = inspectOoxmlPackage(official, "docx");
  assert.equal(rep.ok, true, rep.errors.join("\n"));
  const footerXml = rep.readPartText("word/footer1.xml") ?? "";
  assert.match(footerXml, /PAGE/);
  assert.match(footerXml, /NUMPAGES/);
  const plain = await exportDocxToPlainText(official);
  assert.match(plain, /정기 제직회 공문/);

  const syntheticReview = buildStoredZip({
    "[Content_Types].xml": "<Types/>",
    "_rels/.rels": "<Relationships/>",
    "word/document.xml":
      '<w:document><w:body><w:p><w:commentRangeStart w:id="1"/>' +
      '<w:ins w:id="2"><w:r><w:t>추가 문구</w:t></w:r></w:ins>' +
      '<w:del w:id="3"><w:r><w:delText>삭제 문구</w:delText></w:r></w:del>' +
      "</w:p></w:body></w:document>",
  });
  const audit = await auditDocxStructure(new Uint8Array(syntheticReview));
  assert.equal(audit.commentCount, 1);
  assert.equal(audit.trackedChangeCount, 2);
});

test("XLSX cell input, update, and clear round-trip cleanly (XLSX-001)", async () => {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("입력검증");
  ws.getCell("A1").value = "초기값";
  ws.getCell("B1").value = 12345;
  ws.getCell("A1").value = "수정된 한글값";
  ws.getCell("B1").value = null;
  ws.getCell("C1").value = 99000;
  const buf = new Uint8Array(await wb.xlsx.writeBuffer());
  const rep = inspectOoxmlPackage(buf, "xlsx");
  assert.equal(rep.ok, true, rep.errors.join("\n"));
  const calc = compareXlsxCalculations(buf, [{ cell: "C1", expectedValue: 99000 }]);
  assert.equal(calc.ok, true, calc.failures.join("\n"));
  assert.doesNotMatch(rep.readPartText("xl/worksheets/sheet1.xml") ?? "", /12345/);
});

test("PPTX hanabok-navy slide 2 serializes rect shape fill and styled 3x3 table (PPTX-051/071/141/151)", async () => {
  const { buildPptxPresetBytes } = await importTsModule("src/adapters/office/pptxPresets.ts");
  const deck = await buildPptxPresetBytes("hanabok-navy", "하나복 분기 보고");
  const rep = inspectOoxmlPackage(deck, "pptx");
  assert.equal(rep.ok, true, rep.errors.join("\n"));
  const s2 = rep.readPartText("ppt/slides/slide2.xml") ?? "";
  assert.match(s2, /prst="rect"/);
  assert.match(s2, /<a:tbl>/);
  assert.equal((s2.match(/<a:tr\b/g) ?? []).length, 3);
  assert.match(s2, /1B3C73/);
});

test("XLSX fill-down column and chart trend analytics compute exact results (XLSX-241/301)", async () => {
  const { importCsvIntoXlsx, transformXlsxWorkbook, extractXlsxChartData, computeChartTrendStats } =
    await importTsModule("src/adapters/office/xlsxTransform.ts");
  const csv = "부서,금액\n선교부,600000\n교육부,\n청년부,400000";
  const initial = await importCsvIntoXlsx(null, csv, "자동채우기");
  const filled = await transformXlsxWorkbook(initial, { kind: "fillDownColumn", colIndex: 2 });
  const calc = compareXlsxCalculations(filled, [
    { cell: "B2", expectedValue: 600000 },
    { cell: "B3", expectedValue: 600000 },
    { cell: "B4", expectedValue: 400000 },
  ]);
  assert.equal(calc.ok, true, calc.failures.join("\n"));

  const chart = await extractXlsxChartData(filled);
  const stats = computeChartTrendStats(chart);
  assert.equal(stats.total, 1600000);
  assert.equal(stats.topLabel, "선교부");
  assert.equal(stats.topSharePercent, 37.5);
});

test("PPTX verifies object transforms (a:xfrm), p:spTree ordering, and slide hyperlinks (PPTX-021/041/181)", async () => {
  const { buildPptxPresetBytes } = await importTsModule("src/adapters/office/pptxPresets.ts");
  const { extractPptxHyperlinks } = await importTsModule("src/adapters/office/pptxOutline.ts");

  const deck = await buildPptxPresetBytes("hanabok-navy", "개체 검증");
  const rep = inspectOoxmlPackage(deck, "pptx");
  assert.equal(rep.ok, true, rep.errors.join("\n"));
  const s2 = rep.readPartText("ppt/slides/slide2.xml") ?? "";
  assert.match(s2, /<a:xfrm>/);
  assert.match(s2, /<a:off\b/);
  assert.match(s2, /<a:ext\b/);
  assert.ok((s2.match(/<p:sp\b/g) ?? []).length >= 3, "PPTX-041: expected multiple ordered shapes in p:spTree");

  const syntheticLinkPptx = buildStoredZip({
    "[Content_Types].xml": "<Types/>",
    "_rels/.rels": "<Relationships/>",
    "ppt/slides/slide1.xml":
      '<p:sld><p:cSld><p:spTree><p:sp><p:txBody><a:p><a:r><a:rPr><a:hlinkClick r:id="rId9"/></a:rPr><a:t>하나복</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:sld>',
    "ppt/slides/_rels/slide1.xml.rels":
      '<Relationships><Relationship Id="rId9" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="https://hanabok.org" TargetMode="External"/></Relationships>',
  });
  const links = await extractPptxHyperlinks(new Uint8Array(syntheticLinkPptx));
  assert.equal(links.length, 1);
  assert.equal(links[0].slideNumber, 1);
  assert.equal(links[0].target, "https://hanabok.org");
});

test("DOCX serializes keepNext, widowControl, and word/footnotes.xml (DOCX-041/171)", async () => {
  const { buildDocxPresetBytes } = await importTsModule("src/adapters/office/docxPresets.ts");
  const bytes = await buildDocxPresetBytes("report", "사역 결산 보고서", {
    footnoteText: "제직회 2026년 12월 결의 기준",
  });
  const rep = inspectOoxmlPackage(bytes, "docx");
  assert.equal(rep.ok, true, rep.errors.join("\n"));
  const docXml = rep.readPartText("word/document.xml") ?? "";
  assert.match(docXml, /<w:keepNext\b/);
  assert.match(docXml, /<w:widowControl\b/);
  assert.match(docXml, /<w:footnoteReference\b/);
  const fnXml = rep.readPartText("word/footnotes.xml") ?? "";
  assert.match(fnXml, /제직회 2026년 12월 결의 기준/);
});

test("PPTX serializes line shape, slideMaster/slideLayout parts, and native OOXML bar chart (PPTX-061/121/161)", async () => {
  const { buildPptxPresetBytes, buildPptxChartSlideBytes } = await importTsModule(
    "src/adapters/office/pptxPresets.ts",
  );
  const deck = await buildPptxPresetBytes("hanabok-navy", "연말 보고");
  const rep = inspectOoxmlPackage(deck, "pptx");
  assert.equal(rep.ok, true, rep.errors.join("\n"));
  assert.match(rep.readPartText("ppt/slides/slide3.xml") ?? "", /prst="line"/);
  assert.ok(rep.partNames.includes("ppt/slideMasters/slideMaster1.xml"));
  assert.ok(rep.partNames.includes("ppt/slideLayouts/slideLayout1.xml"));

  const chartDeck = await buildPptxChartSlideBytes(
    "부서별 예산 현황",
    "예산(만원)",
    ["선교부", "교육부", "청년부"],
    [500, 320, 280],
  );
  const chartRep = inspectOoxmlPackage(chartDeck, "pptx");
  assert.equal(chartRep.ok, true, chartRep.errors.join("\n"));
  const chartXml = chartRep.readPartText("ppt/charts/chart1.xml") ?? "";
  assert.match(chartXml, /<c:barChart>/);
  assert.match(chartXml, /선교부/);
});

test("PPTX aligns, distributes, snaps boxes and emits slideNumber field (PPTX-031/171)", async () => {
  const { alignAndDistributeBoxes } = await importTsModule("src/adapters/office/pptxOutline.ts");
  const { buildPptxPresetBytes } = await importTsModule("src/adapters/office/pptxPresets.ts");

  const boxes = [
    { id: "a", x: 10, y: 20, w: 100, h: 40 },
    { id: "b", x: 250, y: 50, w: 100, h: 40 },
    { id: "c", x: 410, y: 80, w: 100, h: 40 },
  ];
  const alignedLeft = alignAndDistributeBoxes(boxes, "alignLeft", 10);
  assert.deepEqual(alignedLeft.map((b) => b.x), [10, 10, 10]);

  const distH = alignAndDistributeBoxes(boxes, "distributeHorizontal");
  assert.equal(distH[0].x, 10);
  assert.equal(distH[1].x, 210);
  assert.equal(distH[2].x, 410);

  const deck = await buildPptxPresetBytes("hanabok-navy", "슬라이드 번호 검증");
  const rep = inspectOoxmlPackage(deck, "pptx");
  assert.equal(rep.ok, true, rep.errors.join("\n"));
  assert.match(rep.readPartText("ppt/slides/slide2.xml") ?? "", /type="slidenum"/);
});

test("XLSX appends dynamic array _xlfn.UNIQUE column and DOCX audits OMML math elements (XLSX-221/DOCX-231)", async () => {
  const { importCsvIntoXlsx, transformXlsxWorkbook } = await importTsModule(
    "src/adapters/office/xlsxTransform.ts",
  );
  const { auditDocxStructure } = await importTsModule("src/adapters/office/docxStats.ts");

  const csv = "부서,금액\n선교부,100\n교육부,200\n선교부,300";
  const initial = await importCsvIntoXlsx(null, csv, "고유목록");
  const withUnique = await transformXlsxWorkbook(initial, { kind: "appendUniqueListColumn", sourceCol: 1 });
  const rep = inspectOoxmlPackage(withUnique, "xlsx");
  assert.equal(rep.ok, true, rep.errors.join("\n"));
  assert.match(rep.readPartText("xl/worksheets/sheet1.xml") ?? "", /_xlfn\.UNIQUE\(A2:A4\)/);
  const calc = compareXlsxCalculations(withUnique, [{ cell: "C2", expectedValue: "선교부" }]);
  assert.equal(calc.ok, true, calc.failures.join("\n"));

  const mathDocx = buildStoredZip({
    "[Content_Types].xml": "<Types/>",
    "_rels/.rels": "<Relationships/>",
    "word/document.xml": "<w:document><w:body><w:p><m:oMath><m:r><m:t>x+1</m:t></m:r></m:oMath></w:p></w:body></w:document>",
  });
  const audit = await auditDocxStructure(new Uint8Array(mathDocx));
  assert.equal(audit.oMathCount, 1);
});

test("DOCX audits floating images (wp:anchor) & content controls (w:sdt) and PPTX audits transition/timing preservation (DOCX-141/211, PPTX-191/201/211)", async () => {
  const { auditDocxStructure } = await importTsModule("src/adapters/office/docxStats.ts");
  const { auditPptxTransitionsAndAnimations } = await importTsModule("src/adapters/office/pptxOutline.ts");

  const docxZip = buildStoredZip({
    "[Content_Types].xml": "<Types/>",
    "_rels/.rels": "<Relationships/>",
    "word/document.xml":
      '<w:document><w:body><w:sdt><w:sdtPr/><w:sdtContent><w:p><w:r><w:t>양식필드</w:t></w:r></w:p></w:sdtContent></w:sdt>' +
      '<w:p><w:r><w:drawing><wp:anchor><wp:docPr id="5" name="float1" descr="부동 그림"/></wp:anchor></w:drawing></w:r></w:p></w:body></w:document>',
  });
  const docAudit = await auditDocxStructure(new Uint8Array(docxZip));
  assert.equal(docAudit.contentControlCount, 1);
  assert.equal(docAudit.floatingImageCount, 1);

  const pptxZip = buildStoredZip({
    "[Content_Types].xml": "<Types/>",
    "_rels/.rels": "<Relationships/>",
    "ppt/slides/slide1.xml":
      '<p:sld><p:cSld><p:spTree/></p:cSld><p:transition spd="med"><p:fade/></p:transition><p:timing><p:tnLst><p:par><p:cTn id="1"/></p:par></p:tnLst></p:timing></p:sld>',
  });
  const motionAudit = await auditPptxTransitionsAndAnimations(new Uint8Array(pptxZip));
  assert.equal(motionAudit.transitionSlideCount, 1);
  assert.equal(motionAudit.animatedSlideCount, 1);
});

test("Multi-step XLSX round-trip preserves all golden parts and calculation oracle after 4 chained transforms (CORE-092/093)", async () => {
  const { transformXlsxWorkbook } = await importTsModule("src/adapters/office/xlsxTransform.ts");
  const orig = fs.readFileSync(path.join(ROOT, "fixtures", "xlsx", "budget-summary.xlsx"));
  const s1 = await transformXlsxWorkbook(new Uint8Array(orig), { kind: "freeze", mode: "topRow" });
  const s2 = await transformXlsxWorkbook(s1, { kind: "autoFilter", enabled: true });
  const s3 = await transformXlsxWorkbook(s2, { kind: "defineNamedRange", name: "결산범위" });
  const s4 = await transformXlsxWorkbook(s3, { kind: "applyReportTableStyle" });

  const rt = compareOoxmlRoundTrip(orig, Buffer.from(s4), { expectedFormat: "xlsx" });
  assert.equal(rt.ok, true, rt.errors.join("\n"));

  const calc = compareXlsxCalculations(Buffer.from(s4), [
    { cell: "B5", expectedFormula: "SUM(B2:B4)", expectedValue: 6500000 },
    { cell: "C5", expectedFormula: "SUM(C2:C4)", expectedValue: 5850000 },
    { cell: "D5", expectedFormula: "AVERAGE(B2:B4)", expectedValue: 2166666.67, tolerance: 0.01 },
  ]);
  assert.equal(calc.ok, true, calc.failures.join("\n"));
});

test("DOCX and PPTX full-feature presets pass OOXML structural round-trip and Korean semantic preservation (CORE-092)", async () => {
  const { buildDocxPresetBytes } = await importTsModule("src/adapters/office/docxPresets.ts");
  const { extractDocxHeadings, exportDocxToPlainText } = await importTsModule("src/adapters/office/docxStats.ts");
  const { buildPptxPresetBytes } = await importTsModule("src/adapters/office/pptxPresets.ts");
  const { extractPptxOutline, extractPptxThemeSummary } = await importTsModule("src/adapters/office/pptxOutline.ts");

  const docx = await buildDocxPresetBytes("report", "연간 사역 보고서", {
    orientation: "landscape",
    margins: "narrow",
    differentFirstPage: true,
    footnoteText: "회계감사 완료",
  });
  const rtDocx = compareOoxmlRoundTrip(Buffer.from(docx), Buffer.from(docx), { expectedFormat: "docx" });
  assert.equal(rtDocx.ok, true, rtDocx.errors.join("\n"));
  assert.ok((await extractDocxHeadings(docx)).length >= 5);
  assert.match(await exportDocxToPlainText(docx), /연간 사역 보고서/);

  const pptx = await buildPptxPresetBytes("hanabok-navy", "하나복 연간 발표");
  const rtPptx = compareOoxmlRoundTrip(Buffer.from(pptx), Buffer.from(pptx), { expectedFormat: "pptx" });
  assert.equal(rtPptx.ok, true, rtPptx.errors.join("\n"));
  assert.equal((await extractPptxOutline(pptx)).length, 3);
  assert.ok((await extractPptxThemeSummary(pptx)).backgroundColors.includes("#1B3C73"));
});

test("Full XLSX formula & transform ecosystem survives load->save->reload round-trip with zero part loss (CORE-092/093)", async () => {
  const { importCsvIntoXlsx, transformXlsxWorkbook } = await importTsModule("src/adapters/office/xlsxTransform.ts");
  const csv = "부서,예산,실적\n선교부,500000,450000\n교육부,300000,320000\n청년부,200000,180000";
  let cur = await importCsvIntoXlsx(null, csv, "종합결산");
  cur = await transformXlsxWorkbook(cur, { kind: "appendStatusFormulaColumn", valueCol: 2, threshold: 300000 });
  cur = await transformXlsxWorkbook(cur, { kind: "appendVarianceCheckColumn", budgetCol: 2, actualCol: 3 });
  cur = await transformXlsxWorkbook(cur, { kind: "appendTextNormalizedColumn", sourceCol: 1 });
  cur = await transformXlsxWorkbook(cur, { kind: "appendJoinedTagColumn", colA: 1, colB: 2 });
  cur = await transformXlsxWorkbook(cur, { kind: "appendUniqueListColumn", sourceCol: 1 });
  cur = await transformXlsxWorkbook(cur, { kind: "appendLookupFormulaRow", keyCol: 1, valueCol: 2, lookupKey: "선교부" });
  cur = await transformXlsxWorkbook(cur, { kind: "appendStatsSummaryBlock", valueCol: 2 });
  cur = await transformXlsxWorkbook(cur, { kind: "appendDateAuditRow", dateIso: "2026-12-27" });
  cur = await transformXlsxWorkbook(cur, { kind: "appendWorkdayScheduleRow", startIso: "2026-12-01", endIso: "2026-12-11" });
  cur = await transformXlsxWorkbook(cur, { kind: "appendLoanPmtSummary", principal: 10000000, annualRate: 0.048, months: 12 });
  cur = await transformXlsxWorkbook(cur, { kind: "groupDetailRows", startRow: 2, endRow: 4 });
  cur = await transformXlsxWorkbook(cur, { kind: "setCellNote", cellRef: "B2", note: "감사 완료" });
  cur = await transformXlsxWorkbook(cur, { kind: "createGroupSummarySheet", groupCol: 1, valueCol: 2 });

  const wbReload = new ExcelJS.Workbook();
  await wbReload.xlsx.load(cur);
  const resaved = Buffer.from(await wbReload.xlsx.writeBuffer());
  const rt = compareOoxmlRoundTrip(Buffer.from(cur), resaved, { expectedFormat: "xlsx" });
  assert.equal(rt.ok, true, rt.errors.join("\n"));
});

test("All 4 Korean DOCX presets and all 4 PPTX presets + native chart pass OOXML round-trip checks (CORE-092)", async () => {
  const { buildDocxPresetBytes } = await importTsModule("src/adapters/office/docxPresets.ts");
  const { buildPptxPresetBytes, buildPptxChartSlideBytes } = await importTsModule("src/adapters/office/pptxPresets.ts");

  for (const preset of ["official", "minutes", "report", "bulletin"]) {
    const bytes = await buildDocxPresetBytes(preset, `테스트_${preset}`, {
      columns: preset === "bulletin" ? 2 : 1,
      footnoteText: "라운드트립 각주",
    });
    const rt = compareOoxmlRoundTrip(Buffer.from(bytes), Buffer.from(bytes), { expectedFormat: "docx" });
    assert.equal(rt.ok, true, `${preset}: ${rt.errors.join("\n")}`);
  }

  for (const preset of ["blank-16x9", "hanabok-navy", "worship-sermon", "standard-4x3"]) {
    const bytes = await buildPptxPresetBytes(preset, `발표_${preset}`);
    const rt = compareOoxmlRoundTrip(Buffer.from(bytes), Buffer.from(bytes), { expectedFormat: "pptx" });
    assert.equal(rt.ok, true, `${preset}: ${rt.errors.join("\n")}`);
  }

  const chartBytes = await buildPptxChartSlideBytes("재정 차트", "금액", ["선교", "교육"], [500, 300]);
  const rtChart = compareOoxmlRoundTrip(Buffer.from(chartBytes), Buffer.from(chartBytes), { expectedFormat: "pptx" });
  assert.equal(rtChart.ok, true, rtChart.errors.join("\n"));
});

test("Real media (PNG), hyperlinks, bookmarks, and chart analytics survive OOXML round-trip across DOCX/XLSX/PPTX + Office Oracle dry-run (CORE-094)", async () => {
  const { Document, Packer, Paragraph, TextRun, ImageRun, ExternalHyperlink, Bookmark } = await import("docx");
  const { auditDocxStructure, computeDocxTextStats } = await importTsModule("src/adapters/office/docxStats.ts");
  const { extractXlsxChartData, computeChartTrendStats } = await importTsModule("src/adapters/office/xlsxTransform.ts");
  const { auditPptxAltText, extractPptxHyperlinks } = await importTsModule("src/adapters/office/pptxOutline.ts");
  const { runOracleBaselineCheck } = await import("../verification/office-oracle/run-oracle-check.mjs");

  const tinyPng = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
    "base64",
  );

  // 1. DOCX with real PNG image + altText + hyperlink + bookmark
  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            children: [
              new Bookmark({ id: "sec1", children: [new TextRun({ text: "하나복 안내" })] }),
              new ExternalHyperlink({
                link: "https://hanabok.org",
                children: [new TextRun({ text: "홈페이지" })],
              }),
              new ImageRun({
                data: tinyPng,
                type: "png",
                transformation: { width: 32, height: 32 },
                altText: { title: "로고", description: "하나복 엠블럼", name: "logo" },
              }),
            ],
          }),
        ],
      },
    ],
  });
  const docxBuf = Buffer.from(await Packer.toBuffer(doc));
  assert.equal(compareOoxmlRoundTrip(docxBuf, docxBuf, { expectedFormat: "docx" }).ok, true);
  const dAudit = await auditDocxStructure(new Uint8Array(docxBuf));
  assert.equal(dAudit.imageCount, 1);
  assert.equal(dAudit.missingAltTextCount, 0);
  assert.equal(dAudit.hyperlinkCount, 1);
  assert.equal(dAudit.bookmarkCount, 1);
  assert.ok((await computeDocxTextStats(new Uint8Array(docxBuf))).charsWithoutSpaces > 0);

  // 2. XLSX chart analytics invariance across ExcelJS round-trip
  const xlsxOrig = fs.readFileSync(path.join(ROOT, "fixtures", "xlsx", "budget-summary.xlsx"));
  const beforeStats = computeChartTrendStats(await extractXlsxChartData(new Uint8Array(xlsxOrig)));
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(xlsxOrig);
  const xlsxSaved = new Uint8Array(await wb.xlsx.writeBuffer());
  const afterStats = computeChartTrendStats(await extractXlsxChartData(xlsxSaved));
  assert.deepEqual(afterStats, beforeStats);

  // 3. PPTX with real PNG image + altText + hyperlink
  const { createRequire } = await import("node:module");
  const PptxGenJS = createRequire(import.meta.url)("pptxgenjs");
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_16x9";
  const s = pptx.addSlide();
  s.addImage({
    data: `image/png;base64,${tinyPng.toString("base64")}`,
    x: 0.5,
    y: 0.5,
    w: 1,
    h: 1,
    altText: "하나복 로고",
  });
  s.addText("하나복 바로가기", {
    x: 2,
    y: 1,
    w: 4,
    h: 0.6,
    hyperlink: { url: "https://hanabok.org" },
  });
  const pptxBuf = Buffer.from(await pptx.write({ outputType: "uint8array" }));
  assert.equal(compareOoxmlRoundTrip(pptxBuf, pptxBuf, { expectedFormat: "pptx" }).ok, true);
  const pAlt = await auditPptxAltText(new Uint8Array(pptxBuf));
  assert.equal(pAlt.totalImages, 1);
  assert.equal(pAlt.missingAltCount, 0);
  const pLinks = await extractPptxHyperlinks(new Uint8Array(pptxBuf));
  assert.ok(pLinks.length >= 1);
  assert.ok(pLinks.every((l) => l.target === "https://hanabok.org"));

  // 4. Office Oracle baseline dry-run check
  const oracle = runOracleBaselineCheck(ROOT);
  assert.equal(oracle.ok, true);
  assert.equal(oracle.results.length, 3);
});

test("End-to-end DOCX comments/track-changes/OMML, PPTX aligned shapes, and Base64 version snapshot round-trip (DOCX-191/201/231, PPTX-031, CORE-054)", async () => {
  const { Document, Packer, Paragraph, TextRun, CommentRangeStart, CommentRangeEnd, CommentReference, InsertedTextRun, DeletedTextRun, Math: DocxMath, MathRun } =
    await import("docx");
  const { auditDocxStructure, diffDocxPlainText } = await importTsModule("src/adapters/office/docxStats.ts");
  const { alignAndDistributeBoxes } = await importTsModule("src/adapters/office/pptxOutline.ts");
  const { encodeBytesToBase64, decodeBase64ToBytes } = await importTsModule("src/adapters/office/localWorkspaceMeta.ts");

  // 1. Real DOCX with comment, tracked ins/del, and OMML math
  const reviewDoc = new Document({
    comments: {
      children: [
        {
          id: 1,
          author: "검토자",
          date: new Date("2026-12-27T00:00:00Z"),
          children: [new Paragraph({ children: [new TextRun("문구 확인 완료")] })],
        },
      ],
    },
    sections: [
      {
        children: [
          new Paragraph({
            children: [
              new CommentRangeStart(1),
              new TextRun("본문 "),
              new CommentRangeEnd(1),
              new CommentReference(1),
              new InsertedTextRun({ id: 1, author: "편집자", date: "2026-12-27T00:00:00Z", text: "추가내용" }),
              new DeletedTextRun({ id: 2, author: "편집자", date: "2026-12-27T00:00:00Z", text: "삭제내용" }),
              new DocxMath({ children: [new MathRun("a+b=c")] }),
            ],
          }),
        ],
      },
    ],
  });
  const reviewBytes = new Uint8Array(await Packer.toBuffer(reviewDoc));
  const b64 = encodeBytesToBase64(reviewBytes);
  const restored = decodeBase64ToBytes(b64);
  assert.equal(compareOoxmlRoundTrip(Buffer.from(reviewBytes), Buffer.from(restored), { expectedFormat: "docx" }).ok, true);
  const audit = await auditDocxStructure(restored);
  assert.equal(audit.commentCount, 1);
  assert.equal(audit.trackedChangeCount, 2);
  assert.equal(audit.oMathCount, 1);
  assert.equal(diffDocxPlainText("a\nb", "a\nc").addedCount, 1);

  // 2. PPTX aligned shapes serialized via pptxgenjs
  const { createRequire } = await import("node:module");
  const PptxGenJS = createRequire(import.meta.url)("pptxgenjs");
  const aligned = alignAndDistributeBoxes(
    [
      { id: "s1", x: 0.5, y: 1.0, w: 2.0, h: 1.0 },
      { id: "s2", x: 3.2, y: 1.4, w: 2.0, h: 1.0 },
      { id: "s3", x: 6.5, y: 1.8, w: 2.0, h: 1.0 },
    ],
    "distributeHorizontal",
  );
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_16x9";
  const slide = pptx.addSlide();
  for (const b of aligned) {
    slide.addShape("rect", { x: b.x, y: b.y, w: b.w, h: b.h, fill: { color: "1B3C73" } });
  }
  const pptxBuf = Buffer.from(await pptx.write({ outputType: "uint8array" }));
  assert.equal(compareOoxmlRoundTrip(pptxBuf, pptxBuf, { expectedFormat: "pptx" }).ok, true);
});

test("DOCX serializes Korean characterSpacing (w:spacing) and horizontal scale (w:w) cleanly (DOCX-021)", async () => {
  const { buildDocxPresetBytes } = await importTsModule("src/adapters/office/docxPresets.ts");
  const bytes = await buildDocxPresetBytes("official", "자간 장평 공문서", {
    characterSpacing: 24,
    scale: 95,
  });
  const rt = compareOoxmlRoundTrip(Buffer.from(bytes), Buffer.from(bytes), { expectedFormat: "docx" });
  assert.equal(rt.ok, true, rt.errors.join("\n"));
  const rep = inspectOoxmlPackage(bytes, "docx");
  const xml = rep.readPartText("word/document.xml") ?? "";
  assert.match(xml, /<w:spacing\b[^>]*w:val="24"/);
  assert.match(xml, /<w:w\b[^>]*w:val="95"/);
});

test("PPTX chart-report preset generates valid native OOXML bar chart deck via buildPptxPresetBytes (PPTX-161)", async () => {
  const { PPTX_PRESETS, buildPptxPresetBytes } = await importTsModule("src/adapters/office/pptxPresets.ts");
  assert.ok(PPTX_PRESETS.some((p) => p.key === "chart-report"));
  const deck = await buildPptxPresetBytes("chart-report", "연간 재정 보고");
  const rt = compareOoxmlRoundTrip(Buffer.from(deck), Buffer.from(deck), { expectedFormat: "pptx" });
  assert.equal(rt.ok, true, rt.errors.join("\n"));
  const rep = inspectOoxmlPackage(Buffer.from(deck), "pptx");
  const chartPart = rep.partNames.find((n) => /^ppt\/charts\/chart\d+\.xml$/i.test(n));
  assert.ok(chartPart, `expected ppt/charts/chart*.xml in ${JSON.stringify(rep.partNames)}`);
  assert.match(rep.readPartText(chartPart) ?? "", /<c:barChart>/);
});

test("MS Office-style RIBBON_TAB_LAYOUTS resolves 100% of labels to real officeCommands across DOCX/XLSX/PPTX", async () => {
  const { officeCommands } = await importTsModule("src/adapters/office/ribbonCommands.ts");
  const { RIBBON_TAB_LAYOUTS, buildActionLookup } = await importTsModule("src/adapters/office/ribbonLayouts.ts");
  for (const [engine, tabs] of Object.entries(RIBBON_TAB_LAYOUTS)) {
    const lookup = buildActionLookup(officeCommands[engine]);
    assert.ok(tabs.length >= 4, `${engine}: expected at least 4 ribbon tabs`);
    for (const tab of tabs) {
      for (const grp of tab.groups) {
        for (const label of grp.actionLabels) {
          assert.ok(lookup.has(label), `${engine} > ${tab.label} > ${grp.title}: missing command "${label}"`);
        }
      }
    }
  }
});

test("Compatibility totals use feature status and Excel oracle covers both IF branches", async () => {
  const report = JSON.parse(fs.readFileSync(path.join(ROOT, "reports/compatibility.json"), "utf8"));
  assert.equal(report.counts.preserveOnly, report.byStatus["preserve-only"]);
  assert.equal(report.counts.unsupported, report.byStatus.unsupported);
  const { runOracleBaselineCheck } = await import("../verification/office-oracle/run-oracle-check.mjs");
  const xlsx = runOracleBaselineCheck().results.find(r => r.id === "golden-xlsx");
  assert.equal(xlsx.calcDetail, "5/5 matched");
});

const mc = "http://schemas.openxmlformats.org/markup-compatibility/2006";
const wordNs = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
const strictNs = "http://purl.oclc.org/ooxml/wordprocessingml/main";

test("CORE-111~120 select first supported Choice and read only active fallback", () => {
  const xml = '<m:AlternateContent xmlns:m="' + mc + '" xmlns:a="urn:a" xmlns:b="urn:b">' +
    '<m:Choice Requires="a b">both</m:Choice><m:Choice Requires="a">first</m:Choice>' +
    '<m:Choice Requires="a">second</m:Choice><m:Fallback><t><![CDATA[대체]]></t></m:Fallback></m:AlternateContent>';
  assert.deepEqual(inspectMarkup(xml, new Set(["urn:a"])).selections, [{ branch: "Choice", text: "first" }]);
  assert.equal(inspectMarkup(xml, new Set(["urn:a", "urn:b"])).selections[0].text, "both");
  assert.deepEqual(inspectMarkup(xml).selections, [{ branch: "Fallback", text: "대체" }]);
  assert.ok(inspectMarkup(xml.replace("a b", "missing")).errors.includes("MC_REQUIRES"));
  assert.ok(inspectMarkup(xml.replace(/<m:Fallback>.*<\/m:Fallback>/, "")).errors.includes("MC_NO_BRANCH"));
});

test("CORE-111~120 round trip diagnoses losses without rejecting prefix or ID changes", () => {
  const doc = '<w:document xmlns:w="' + wordNs + '" xmlns:m="' + mc + '" xmlns:x="urn:vendor" m:Ignorable="x"><w:p x:id="7"/></w:document>';
  const rel = '<Relationship Id="r1" Type="urn:custom" Target="extra.xml"/>';
  function make(body = doc, link = rel, extra = true) {
    return buildStoredZip({
      "[Content_Types].xml": '<Types><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
      "_rels/.rels": '<Relationships><Relationship Id="root" Type="main" Target="word/document.xml"/></Relationships>',
      "word/document.xml": body,
      "word/_rels/document.xml.rels": "<Relationships>" + link + "</Relationships>",
      ...(extra ? { "word/extra.xml": '<s:p xmlns:s="' + strictNs + '"/>' } : {}),
    });
  }
  const before = make();
  assert.equal(checkOfficeSave(new ArrayBuffer(0), before, "docx"), null);
  assert.equal(checkOfficeSave(before, before, "docx"), null);
  assert.match(checkOfficeSave(before, make(doc.replace('x:id="7"', "")), "docx"), /MC_ATTRIBUTE_LOSS/);
  assert.match(checkOfficeSave(before, make(doc, ""), "docx"), /RELATIONSHIP_LOSS/);
  assert.match(checkOfficeSave(before, make(doc, "", false), "docx"), /SILENT_PART_LOSS/);
  assert.match(checkOfficeSave(before, make("<broken>"), "docx"), /INVALID_XML/);
  assert.match(checkOfficeSave(before, before, "pptx"), /FORMAT_MISMATCH/);
  assert.throws(() => checkOfficeSave(before, before.subarray(0, 20), "docx"), /INVALID_ZIP/);
  const withExtension = make(doc.replace("</w:document>", '<w:extLst><w:ext uri="vendor"/></w:extLst></w:document>'));
  assert.match(checkOfficeSave(withExtension, before, "docx"), /EXT_URI_LOSS/);
  const compare = (after, options) => compareOoxmlRoundTrip(before, after, options);
  const same = compare(make(doc.replace("xmlns:x", "xmlns:v").replace('="x"', '="v"').replace("x:id", "v:id"),
    rel.replace("r1", "r2").replace("extra.xml", "/word/extra.xml")));
  assert.deepEqual(same.errors, []);
  assert.deepEqual(same.warnings, ["MIXED_CONFORMANCE"]);
  assert.deepEqual(same.markup.families.sort(), ["Strict", "Transitional"]);
  assert.match(compare(make(doc.replace(' m:Ignorable="x"', ""))).errors.join(), /MC_IGNORABLE_LOSS/);
  assert.match(compare(make(doc.replace('x:id="7"', 'x:id="8"'))).errors.join(), /MC_ATTRIBUTE_LOSS/);
  assert.match(compare(make(doc, "")).errors.join(), /RELATIONSHIP_LOSS/);
  assert.match(compare(make(doc, "", false)).errors.join(), /SILENT_PART_LOSS/);
  assert.match(compare(make(doc, ""), { allowedRemovedParts: ["word/_rels/document.xml.rels"] }).errors.join(), /RELATIONSHIP_LOSS/);
  const policy = { allowedRemovedParts: ["word/extra.xml"] };
  assert.deepEqual(compare(make(doc, "", false), policy).errors, []);
  assert.match(compare(make(doc, rel, false), policy).errors.join(), /DANGLING_REL/);
  const ext = '<w:extLst><w:ext uri="u"/><w:ext uri="u"/></w:extLst>';
  assert.match(compare(make(doc.replace("</w:document>", ext + "</w:document>"))).errors.join(), /EXT_URI_COLLISION/);
  assert.deepEqual(inspectMarkup('<root><extLst><ext uri="u"/></extLst><extLst><ext uri="u"/></extLst></root>').errors, []);
});

test("CORE-186~189 XML 구조·외부 관계·그림 크기를 편집기 로드 전에 검사한다", () => {
  const types = '<Types><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>';
  function inspect(body, rel = "", extra = {}) {
    return inspectOoxmlPackage(buildStoredZip({
      "[Content_Types].xml":types,
      "_rels/.rels":'<Relationships><Relationship Id="a" Target="word/document.xml"/></Relationships>',
      "word/document.xml":body,
      "word/_rels/document.xml.rels":"<Relationships>"+rel+"</Relationships>",
      ...extra,
    }),"docx");
  }
  const link = '<Relationship Id="r1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="https://example.org/" TargetMode="External"/>';
  assert.deepEqual(inspect("<doc/>",link).errors,[]);
  assert.match(inspect("<doc/>",link.replace("hyperlink","image")).errors.join(),/EXTERNAL_REL/);
  assert.match(inspect("<doc/>",link.replace("https://example.org/","file:local")).errors.join(),/EXTERNAL_REL/);
  assert.match(inspect("<!DOCTYPE doc><doc/>").errors.join(),/XML_SECURITY/);
  assert.match(inspect("<doc/>","",{"custom/other.XML":"<!DOCTYPE a><a/>"}).errors.join(),/XML_SECURITY/);
  const tree = n=>"<a>".repeat(n)+"</a>".repeat(n);
  assert.deepEqual(inspect(tree(128)).errors,[]);
  assert.match(inspect(tree(129)).errors.join(),/XML_DEPTH/);
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=","base64");
  assert.deepEqual(inspect("<doc/>","",{"word/media/small.png":png}).errors,[]);
  png.writeUInt32BE(8193,16);
  assert.match(inspect("<doc/>","",{"word/media/big.png":png}).errors.join(),/IMAGE_LIMIT/);
});

test("CORE-183~185·189~190 허용 링크·인라인 그림과 다운로드 이름 경계", async () => {
  const {safeLink, inlineImagePixels, downloadName, rasterPixels} = await import("../src/adapters/office/inputSafety.js");
  assert.equal(safeLink("https://example.org/문서"),true);
  assert.equal(safeLink("mailto:test@example.org"),true);
  for (const uri of ["javascript:void(0)","file:local","//example.org","data:text/plain,a"]) assert.equal(safeLink(uri),false);
  const png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
  assert.equal(inlineImagePixels("data:image/png;base64,"+png),1);
  assert.equal(inlineImagePixels("data:image/jpeg;base64,"+png),0);
  assert.equal(inlineImagePixels("data:image/svg+xml;base64,"+png),0);
  assert.equal(inlineImagePixels("https://example.org/image.png"),0);
  const data = Buffer.from(png,"base64");
  data.writeUInt32BE(4096,16);
  data.writeUInt32BE(4097,20);
  assert.equal(rasterPixels(data,"png"),0);
  assert.equal(downloadName("주보.DOCX","docx"),"주보.docx");
  assert.equal(downloadName("CON. ","pdf"),"_CON.pdf");
  assert.equal(downloadName("file","exe"),"file.bin");
  assert.equal(downloadName("...","csv"),"document.csv");
  assert.equal(downloadName("가","xlsx"),"가.xlsx");
  assert.doesNotMatch(downloadName("../문서\\a:\u202e?.pptx","pptx"),/[\\/:?\u202e]/);
  assert.ok(downloadName("한".repeat(300),"docx").length<=85);
});

import { anonymizeGeneratedFixture, baselineChanges, featureIds, isReviewed, randomSequence,
  settings, structureDiff } from "../verification/evidence.mjs";
import { linkedIds } from "../verification/failure-reporter.mjs";
import { unzipSync } from "fflate";

test("CORE-291~300 synthetic author fields are replaced without changing document XML", () => {
  for (const name of ["docx/korean-official-doc.docx","xlsx/budget-summary.xlsx","pptx/worship-slides.pptx"]) {
    const bytes = fs.readFileSync(path.join(ROOT,"fixtures",name));
    const original = unzipSync(bytes);
    const clean = unzipSync(anonymizeGeneratedFixture(bytes));
    const core = Buffer.from(clean["docProps/core.xml"]).toString();
    assert.match(core,/<dc:creator>Hanabok Office<\/dc:creator>/);
    assert.match(core,/2000-01-01T00:00:00Z/);
    for (const part of Object.keys(original)) {
      if (!part.startsWith("docProps/")) assert.deepEqual(clean[part],original[part]);
    }
  }
});

test("CORE-291~300 baseline drift, pending approval, deterministic run and feature links", () => {
  const prior = {hashes:{"font.otf":"A","test.mjs":"A"},settings,referenceOffice:{pinnedBuild:null}};
  const changed = {hashes:{"font.otf":"B","new.png":"B"},settings:{...settings,seed:1},referenceOffice:{pinnedBuild:"v1"}};
  assert.deepEqual(baselineChanges(prior,prior),[]);
  assert.deepEqual(baselineChanges(prior,changed),["font.otf","test.mjs","new.png","settings","referenceOffice"]);
  assert.equal(isReviewed({status:"initial"},"new","old"),false);
  assert.equal(isReviewed({status:"initial"},"old","old"),true);
  assert.equal(isReviewed({status:"pending"}),false);
  assert.equal(isReviewed({status:"approved"}),false);
  assert.equal(isReviewed({status:"approved",reviewer:"test",reason:"case",reference:"PR-test"}),true);
  const first = randomSequence(), second = randomSequence();
  assert.deepEqual(Array.from({length:20},first),Array.from({length:20},second));
  assert.deepEqual(linkedIds("CORE-291~293","a"),["CORE-291","CORE-292","CORE-293"]);
  assert.deepEqual(linkedIds("visual","ribbon.visual.spec.mjs"),["CORE-096"]);
  assert.deepEqual(featureIds("ROUNDTRIP_XLSX_EDITED"),["CORE-093","CORE-298"]);
  assert.deepEqual(structureDiff({removedParts:["a.xml"],errors:["loss"]}).removedParts,["a.xml"]);
});
