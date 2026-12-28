#!/usr/bin/env node
/**
 * Generates deterministic golden OOXML fixtures under `fixtures/` for
 * automated OPC integrity, XML structure, and round-trip regression testing.
 */
import { anonymizeGeneratedFixture } from "./evidence.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import {
  AlignmentType,
  Document,
  HeadingLevel,
  Packer,
  PageBreak,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import ExcelJS from "exceljs";

const require = createRequire(import.meta.url);
const PptxGenJS = require("pptxgenjs");

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

async function generateDocxFixture() {
  const doc = new Document({
    styles: {
      default: {
        document: {
          run: { font: "KimjungchulGothic", size: 22 },
        },
      },
    },
    sections: [
      {
        children: [
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: "하나복오피스 공문서 호환성 기준 문서",
                font: "KimjungchulGothic",
                bold: true,
                size: 32,
                color: "1B3C73",
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.BOTH,
            children: [
              new TextRun({
                text: "본 문서는 DOCX 글꼴(김정철서체), 문단 정렬, 제목 스타일, 글머리 기호, 표 및 쪽 나누기 라운드트립 검증을 위한 기준 파일입니다.",
                font: "KimjungchulGothic",
              }),
            ],
          }),
          new Paragraph({
            bullet: { level: 0 },
            children: [new TextRun({ text: "항목 1: 글머리 기호 목록 보존 확인", font: "KimjungchulGothic" })],
          }),
          new Paragraph({
            bullet: { level: 0 },
            children: [new TextRun({ text: "항목 2: 표 구조 및 셀 병합 확인", font: "KimjungchulGothic" })],
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph("구분")] }),
                  new TableCell({ children: [new Paragraph("담당")] }),
                  new TableCell({ children: [new Paragraph("비고")] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph("예배부")] }),
                  new TableCell({ children: [new Paragraph("주보 편집")] }),
                  new TableCell({ children: [new Paragraph("정상")] }),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ columnSpan: 2, children: [new Paragraph("합계 (2열 병합)")] }),
                  new TableCell({ children: [new Paragraph("완료")] }),
                ],
              }),
            ],
          }),
          new Paragraph({ children: [new PageBreak()] }),
          new Paragraph({
            children: [new TextRun({ text: "2페이지: 쪽 나누기 이후 본문", font: "KimjungchulGothic" })],
          }),
        ],
      },
    ],
  });

  const outPath = path.join(ROOT, "fixtures", "docx", "korean-official-doc.docx");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, anonymizeGeneratedFixture(await Packer.toBuffer(doc)));
  return outPath;
}

async function generateXlsxFixture() {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Hanabok Office";
  const ws = wb.addWorksheet("부서별_예산안", {
    views: [{ state: "frozen", ySplit: 1 }],
    pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });

  ws.columns = [
    { header: "부서", key: "dept", width: 18 },
    { header: "예산액", key: "budget", width: 16 },
    { header: "집행액", key: "spent", width: 16 },
    { header: "상태", key: "status", width: 14 },
  ];

  ws.addRow({ dept: "선교부", budget: 3000000, spent: 2400000, status: { formula: 'IF(C2<=B2,"정상","초과")', result: "정상" } });
  ws.addRow({ dept: "교육부", budget: 2000000, spent: 1850000, status: { formula: 'IF(C3<=B3,"정상","초과")', result: "정상" } });
  ws.addRow({ dept: "봉사부", budget: 1500000, spent: 1600000, status: { formula: 'IF(C4<=B4,"정상","초과")', result: "초과" } });
  ws.addRow({
    dept: "합계",
    budget: { formula: "SUM(B2:B4)", result: 6500000 },
    spent: { formula: "SUM(C2:C4)", result: 5850000 },
    status: { formula: "AVERAGE(B2:B4)", result: 2166666.67 },
  });

  for (let r = 2; r <= 5; r++) {
    ws.getCell(`B${r}`).numFmt = "#,##0";
    ws.getCell(`C${r}`).numFmt = "#,##0";
  }
  ws.autoFilter = "A1:D1";

  const outPath = path.join(ROOT, "fixtures", "xlsx", "budget-summary.xlsx");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, anonymizeGeneratedFixture(Buffer.from(await wb.xlsx.writeBuffer())));
  return outPath;
}

async function generatePptxFixture() {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_16x9";
  pptx.author = "Hanabok Office";
  pptx.title = "하나복오피스 발표 호환성 기준 자료";

  const s1 = pptx.addSlide();
  s1.addText("하나복오피스 프레젠테이션 기준 자료", {
    x: 0.8,
    y: 1.5,
    w: 8.4,
    h: 1.2,
    fontFace: "KimjungchulGothic",
    fontSize: 32,
    bold: true,
    color: "1B3C73",
    align: "center",
  });
  s1.addNotes("1번 슬라이드 발표자 노트: 환영 인사 및 주제 소개");

  const s2 = pptx.addSlide();
  s2.addText("도형 및 표 배치 검증", {
    x: 0.6,
    y: 0.4,
    w: 8.8,
    h: 0.6,
    fontFace: "KimjungchulGothic",
    fontSize: 22,
    bold: true,
  });
  s2.addShape(pptx.ShapeType.roundRect, {
    x: 0.8,
    y: 1.3,
    w: 3.5,
    h: 1.8,
    fill: { color: "21579A" },
  });
  s2.addTable(
    [
      [{ text: "항목" }, { text: "상태" }],
      [{ text: "슬라이드쇼" }, { text: "구현 완료" }],
    ],
    { x: 4.8, y: 1.3, w: 4.4, fontFace: "KimjungchulGothic", fontSize: 14 },
  );
  s2.addNotes("2번 슬라이드 발표자 노트: 도형과 표 레이아웃 확인");

  const outPath = path.join(ROOT, "fixtures", "pptx", "worship-slides.pptx");
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, anonymizeGeneratedFixture(await pptx.write({ outputType: "nodebuffer" })));
  return outPath;
}

const files = await Promise.all([
  generateDocxFixture(),
  generateXlsxFixture(),
  generatePptxFixture(),
]);
console.log("Generated golden fixtures:\n - " + files.map((f) => path.relative(ROOT, f)).join("\n - "));
