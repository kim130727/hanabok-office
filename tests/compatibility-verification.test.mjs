import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { Document, Packer, Paragraph, Table, TableCell, TableRow, TextRun } from "docx";
import ExcelJS from "exceljs";

const require = createRequire(import.meta.url);
const PptxGenJS = require("pptxgenjs");

import { validateCapabilities, validateContracts } from "../verification/validate-contracts.mjs";
import { inspectOoxmlPackage } from "../verification/ooxml-inspector.mjs";

test("compatibility/capabilities.json covers all 100 groups and 1,000 unique features", () => {
  const result = validateCapabilities();
  assert.equal(result.ok, true, result.errors.join("\n"));
  assert.equal(result.featureIds.size, 1000);
  assert.deepEqual(result.summary.byProduct, {
    DOCX: 250,
    XLSX: 400,
    PPTX: 250,
    CORE: 100,
  });
  assert.deepEqual(result.summary.byPriority, {
    P0: 430,
    P1: 410,
    P2: 160,
  });
});

test("all Contract-First JSON specs under specs/ conform to contract.schema.json", () => {
  const result = validateContracts();
  assert.equal(result.ok, true, result.errors.join("\n"));
  assert.ok(result.contractCount >= 4, "Expected at least 4 starter P0 contracts");
});

test("OOXML OPC inspector validates generated DOCX package (DOCX-101 / CORE-001)", async () => {
  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            children: [new TextRun({ text: "하나복오피스 공문서 테스트", font: "KimjungchulGothic" })],
          }),
          new Table({
            rows: [
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph("항목")] }),
                  new TableCell({ children: [new Paragraph("내용")] }),
                ],
              }),
            ],
          }),
        ],
      },
    ],
  });
  const buf = await Packer.toBuffer(doc);
  const report = inspectOoxmlPackage(buf, "docx");
  assert.equal(report.ok, true, report.errors.join("\n"));
  assert.equal(report.detectedFormat, "docx");
  assert.equal(report.danglingTargets.length, 0);
  assert.equal(report.securityFlags.hasVbaMacros, false);
});

test("OOXML OPC inspector validates generated XLSX package (XLSX-021 / CORE-001)", async () => {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("예산안");
  ws.addRow(["구분", "금액"]);
  ws.addRow(["선교부", 1500000]);
  ws.views = [{ state: "frozen", ySplit: 1 }];
  ws.autoFilter = "A1:B1";
  const buf = Buffer.from(await wb.xlsx.writeBuffer());
  const report = inspectOoxmlPackage(buf, "xlsx");
  assert.equal(report.ok, true, report.errors.join("\n"));
  assert.equal(report.detectedFormat, "xlsx");
  assert.equal(report.danglingTargets.length, 0);
});

test("OOXML OPC inspector validates generated PPTX package (PPTX-001 / CORE-001)", async () => {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_16x9";
  const slide = pptx.addSlide();
  slide.addText("하나복오피스 발표 테스트", { x: 1, y: 1, fontFace: "KimjungchulGothic" });
  const buf = await pptx.write({ outputType: "nodebuffer" });
  const report = inspectOoxmlPackage(buf, "pptx");
  assert.equal(report.ok, true, report.errors.join("\n"));
  assert.equal(report.detectedFormat, "pptx");
  assert.equal(report.danglingTargets.length, 0);
});

test("OOXML OPC inspector rejects corrupt ZIP buffers (CORE-067)", () => {
  assert.throws(
    () => inspectOoxmlPackage(Buffer.from("not-a-zip-archive")),
    /INVALID_ZIP/,
  );
});
