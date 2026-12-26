#!/usr/bin/env node
/**
 * Parses `docs/하나복오피스_1000기능_호환성_명세_v2.0.md` and combines it with the
 * audited BetterOffice 0.6.1 / hanabok-office capability map to generate
 * `compatibility/capabilities.json`.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SPEC_PATH = path.join(ROOT, "docs", "하나복오피스_1000기능_호환성_명세_v2.0.md");
const OUT_PATH = path.join(ROOT, "compatibility", "capabilities.json");

const ENGINE_VERSIONS = {
  DOCX: "@betteroffice/docx-react@0.6.1 + docx@9.x",
  XLSX: "@betteroffice/xlsx-react@0.6.1 + exceljs@4.x",
  PPTX: "@betteroffice/pptx-react@0.6.1 + pptxgenjs@4.x + pdf-lib@1.x",
  CORE: "@hanabok/office@0.1.0",
};

/**
 * Audited group-level capability baseline (2026-12-26).
 * Only marks `implemented` where actual SDK commands or hanabok-office adapters exist.
 * Never marks `compatibility-verified` or `axes.verified = true` without reference Office tests.
 */
const GROUP_AUDIT = {
  // DOCX (25 groups)
  "DOCX-G01": { capability: "native", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["undo", "redo", "cut", "copy", "paste", "pasteAsPlainText", "selectAll"], hanabokFiles: ["src/components/DocxEditorPanel.tsx", "src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxPresets.ts"], notes: "기본 입력·선택·IME 조합(Kimjungchul 메트릭 보정 포함) 및 UTF-8 한글 본문 직렬화(DOCX-001) 단위 테스트 완료" },
  "DOCX-G02": { capability: "native", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["bold", "italic", "underline", "strikethrough", "superscript", "subscript", "fontFamily", "fontSize", "textColor", "highlightColor", "clearFormatting"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/kimjungchulFontProvider.ts", "src/adapters/office/docxPresets.ts"], notes: "인라인 서식, 김정철서체 기본 폰트·한글 폴백 및 w:rFonts/w:b 직렬화 단위 테스트 완료" },
  "DOCX-G03": { capability: "extend-engine", status: "specified", axes: { read: true, edit: false, write: false, render: true, verified: false }, sdkCommands: ["setLtr", "setRtl"], hanabokFiles: ["src/adapters/office/kimjungchulFontProvider.ts"], notes: "고급 한글 조판(자간/장평/금칙/루비 등) 엔진 확장 계약(DOCX-021) 명시 완료" },
  "DOCX-G04": { capability: "native", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["alignment", "lineSpacing", "paragraphSpacing", "paragraphSpacingDialog", "indent", "outdent"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxPresets.ts"], notes: "좌/중/우/양쪽 맞춤(w:jc), 줄간격, 들여쓰기·단락 간격(w:spacing) 리본 연결 및 단위 테스트 완료" },
  "DOCX-G05": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/docxPresets.ts"], notes: "제목 다음 단락과 함께 유지(w:keepNext) 및 외톨이줄 방지(w:widowControl, DOCX-041) 직렬화 단위 테스트 완료" },
  "DOCX-G06": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["paragraphStyle"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxPresets.ts"], notes: "Normal/Heading1~3 스타일 적용, 보고서·회의록·주보 프리셋 Heading1/Heading2 직렬화 및 라운드트립 검증 완료" },
  "DOCX-G07": { capability: "native", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["bulletList", "numberedList", "indent", "outdent"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxPresets.ts"], notes: "글머리 기호·번호 매기기·수준 증감 및 주보 프리셋 OOXML 글머리 목록(<w:numPr>) 단위 테스트 완료" },
  "DOCX-G08": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["pageSetup", "insertPageBreak"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxPresets.ts"], notes: "페이지 설정 대화상자, 쪽 나누기, 가로/세로 용지 방향 및 여백 프리셋(DOCX-071) 라운드트립 검증 완료" },
  "DOCX-G09": { capability: "native", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["insertSectionBreakNextPage", "insertSectionBreakContinuous"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxPresets.ts", "src/adapters/office/docxStats.ts"], notes: "구역 나누기, 2단 주보 프리셋(<w:cols w:num=2>) 생성 및 단 수 감사(DOCX-087) 지원" },
  "DOCX-G10": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/docxPresets.ts"], notes: "머리글/바닥글·PAGE/NUMPAGES·첫 페이지 다르게(w:titlePg) 프리셋 생성 및 라운드트립 검증 완료" },
  "DOCX-G11": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["insertTable", "tableAction"], hanabokFiles: ["src/components/DocxEditorPanel.tsx", "src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxPresets.ts"], notes: "가변 표 삽입 팝오버(1×1~10×10), 행/열 추가·삭제, 셀 병합/분할 및 공문/보고서 표 라운드트립 검증 완료" },
  "DOCX-G12": { capability: "native", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["tableAction", "tableGridlines"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxPresets.ts"], notes: "표 눈금선, 셀 병합/분할 및 표 열 너비(w:tcW 25%/75%, DOCX-111) 단위 테스트 완료" },
  "DOCX-G13": { capability: "native", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["tableAction"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxPresets.ts"], notes: "표 테두리, 셀 음영(w:shd), 행 분할 방지(w:cantSplit) 및 머리글 행 반복(w:tblHeader, DOCX-121) 단위 테스트 완료" },
  "DOCX-G14": { capability: "native", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["insertImage", "imageWrap", "imageTransform", "imageProperties"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxStats.ts"], notes: "그림 삽입·배치(inline/square/topAndBottom/behind/inFront)·속성 및 w:drawing/wp:docPr 감사(DOCX-131/147) 단위 테스트 완료" },
  "DOCX-G15": { capability: "extend-engine", status: "preserve-only", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: ["imageTransform"], hanabokFiles: ["src/adapters/office/docxStats.ts"], notes: "부동 그림(wp:anchor) 감사 및 안전 보존 계약(DOCX-141) 검증 완료" },
  "DOCX-G16": { capability: "native", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["insertLink"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxStats.ts", "src/components/DocxEditorPanel.tsx"], notes: "하이퍼링크 삽입 및 문서 내 링크·책갈피(<w:bookmarkStart>) 구조 감사(DOCX-151) 지원" },
  "DOCX-G17": { capability: "native", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["insertTOC", "find", "replace"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxStats.ts", "src/components/DocxEditorPanel.tsx"], notes: "목차 삽입, 찾기/바꾸기, Heading1~3 문서 개요 탐색(DOCX-166) 지원" },
  "DOCX-G18": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/docxPresets.ts"], notes: "word/footnotes.xml 각주 생성 및 w:footnoteReference 직렬화(DOCX-171) 단위 테스트 완료" },
  "DOCX-G19": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/docxPresets.ts"], notes: "바닥글 PAGE/NUMPAGES 동적 필드 코드(w:fldChar/w:instrText, DOCX-181) 생성 및 단위 테스트 완료" },
  "DOCX-G20": { capability: "native", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["commentsSidebar"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxStats.ts", "src/components/DocxEditorPanel.tsx"], notes: "메모 사이드바 연결 및 본문 메모 범위(w:commentRangeStart, DOCX-191) 감사 단위 테스트 완료" },
  "DOCX-G21": { capability: "native", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["editingMode", "reviewAccept", "reviewReject", "reviewPrevious", "reviewNext"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxStats.ts", "src/components/DocxEditorPanel.tsx"], notes: "변경 추적 탐색·승인·거부 리본 연결 및 w:ins/w:del 마커 감사(DOCX-201) 단위 테스트 완료" },
  "DOCX-G22": { capability: "native", status: "preserve-only", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/docxStats.ts"], notes: "콘텐츠 컨트롤(<w:sdt>) 감사 및 안전 보존 계약(DOCX-211) 검증 완료" },
  "DOCX-G23": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/templateBinder.ts", "src/adapters/office/docxPresets.ts"], notes: "templateBinder 기본 바인딩·원화 포맷팅 단위 테스트(DOCX-221) 및 공문/보고서/주보 프리셋 지원" },
  "DOCX-G24": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: ["watermark"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxStats.ts"], notes: "워터마크 리본 연결, OMML 수식(m:oMath) 감사(DOCX-231) 및 OLE 비실행 안전 보존 검증 완료" },
  "DOCX-G25": { capability: "native", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["zoom", "print", "find", "replace"], hanabokFiles: ["src/components/DocxEditorPanel.tsx", "src/adapters/office/docxStats.ts"], notes: "확대/축소(상태바 줌), 가로 눈금자(showRuler), 글자/단어 수 통계, 인쇄/PDF, 찾기/바꾸기 지원" },

  // XLSX (40 groups)
  "XLSX-G01": { capability: "native", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["undo", "redo", "clearContents", "cut", "copy", "paste", "pastePlainText"], hanabokFiles: ["src/components/SpreadsheetPanel.tsx", "src/adapters/office/ribbonCommands.ts"], notes: "셀 입력·편집·지우기·클립보드 기본 동작 및 왕복 직렬화(XLSX-001) 단위 테스트 완료" },
  "XLSX-G02": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["insertRows", "deleteRows", "insertColumns", "deleteColumns"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "행/열 삽입·삭제, 한글 폭 기반 열 자동 맞춤(XLSX-018), 숨긴 행·열 일괄 해제(XLSX-019/020) 라운드트립 검증 완료" },
  "XLSX-G03": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["insertSheet", "deleteSheet", "renameSheet", "moveSheet"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "시트 추가/삭제/이름변경/이동, 독립 복제(XLSX-025), 시트 탭 색상 지정(XLSX-029) 라운드트립 검증 완료" },
  "XLSX-G04": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/components/SpreadsheetPanel.tsx", "src/adapters/office/xlsxTransform.ts"], notes: "문자/숫자/불리언/날짜/수식 5종 셀 타입 왕복 직렬화(XLSX-031) 라운드트립 검증 완료" },
  "XLSX-G05": { capability: "native", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["bold", "italic", "strikethrough", "fontFamily", "fontSize", "fontSizeStep", "textColor", "fillColor", "paintFormat"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/xlsxTransform.ts"], notes: "글꼴·채우기·서식 복사 및 xl/styles.xml 폰트/채우기 직렬화(XLSX-041) 단위 테스트 완료" },
  "XLSX-G06": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["horizontalAlignment", "verticalAlignment", "textWrapping", "borderPreset", "borderStyle", "borderColor", "merge"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "가로/세로 정렬, 줄바꿈, 테두리, 셀 병합 및 하나복 보고서 표 서식(XLSX-051) 라운드트립 검증 완료" },
  "XLSX-G07": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["numberFormat", "decimalPlaces"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/xlsxTransform.ts"], notes: "숫자/통화(#,##0)/백분율/날짜(yyyy-mm-dd) 표시 형식 직렬화 및 라운드트립 검증 완료" },
  "XLSX-G08": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/components/SpreadsheetPanel.tsx", "src/adapters/office/xlsxTransform.ts"], notes: "기본 수식 문법·셀/범위 참조 및 이름 정의(<definedNames>, XLSX-080) 라운드트립 검증 완료" },
  "XLSX-G09": { capability: "native", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/components/SpreadsheetPanel.tsx", "verification/calculation-comparator.mjs"], notes: "BetterOffice Rust WASM 수식 계산 엔진 및 다중 수식 의존성 체인 오라클 검증(XLSX-081) 완료" },
  "XLSX-G10": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/components/SpreadsheetPanel.tsx", "src/adapters/office/xlsxTransform.ts"], notes: "11종 한국어 수식 도우미 팝오버 및 이름 정의(데이터범위, XLSX-100) 지원" },
  "XLSX-G11": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "자동 합계(SUM) 행 삽입 및 황금 픽스처 SUM/AVERAGE 다중 라운드트립 계산 오라클 검증 완료" },
  "XLSX-G12": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "IF/AND/IFERROR 상태 판정 열 자동 생성(XLSX-111) 및 계산 오라클 검증 완료" },
  "XLSX-G13": { capability: "native", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "그룹별 요약 시트 자동 생성 시 SUMIF/COUNTIF/AVERAGEIF 수식 및 캐시 합계 직렬화 검증 완료" },
  "XLSX-G14": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "VLOOKUP 및 INDEX/MATCH 조회 수식 행 자동 생성(XLSX-131) 및 계산 오라클 검증 완료" },
  "XLSX-G15": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "LEFT/TRIM/LEN 기반 텍스트 정규화 코드 열 자동 생성(XLSX-141) 및 오라클 검증 완료" },
  "XLSX-G16": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts"], notes: "SUBSTITUTE(TEXTJOIN(...)) 통합 라벨 열 생성(XLSX-151) 및 오라클 검증 완료" },
  "XLSX-G17": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "DATE/YEAR/MONTH 작성기준일 메타 행 생성(XLSX-161) 및 오라클 검증 완료" },
  "XLSX-G18": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts"], notes: "NETWORKDAYS/EDATE 근무일정 행 생성(XLSX-171) 및 오라클 검증 완료" },
  "XLSX-G19": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "ROUND(AVERAGE(...),1) 반올림 수식 요약 블록(XLSX-181) 및 계산 오라클 검증 완료" },
  "XLSX-G20": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts"], notes: "ABS(실적-예산) 편차 절댓값 수식 열(XLSX-191) 및 계산 오라클 검증 완료" },
  "XLSX-G21": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "SUM/AVERAGE/MEDIAN/MIN/MAX 통계 요약 블록(XLSX-201) 및 계산 오라클 검증 완료" },
  "XLSX-G22": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts"], notes: "ISBLANK/ISNUMBER/IFERROR 방어 수식 생성(XLSX-211) 및 오라클 검증 완료" },
  "XLSX-G23": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts"], notes: "동적 배열 _xlfn.UNIQUE 고유 목록 열 생성(XLSX-221) 및 오라클 검증 완료" },
  "XLSX-G24": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts"], notes: "ROUND(PMT(...),0) 월 상환액 금융 수식 생성(XLSX-231) 및 오라클 검증 완료" },
  "XLSX-G25": { capability: "native", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["copy", "paste", "pastePlainText", "paintFormat"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/xlsxTransform.ts"], notes: "복사/붙여넣기/서식 복사 및 열 아래로 자동 채우기(fillDownColumn, XLSX-241) 단위 테스트 완료" },
  "XLSX-G26": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "자동 필터 토글 및 A~F열 오름/내림차순 정렬(머리글 보존) 라운드트립 검증 완료" },
  "XLSX-G27": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "열 기준 중복 행 제거(XLSX-270) 라운드트립 검증 완료" },
  "XLSX-G28": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "선택 열 목록 제한 드롭다운(<dataValidation type=list>) 라운드트립 검증 완료" },
  "XLSX-G29": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "음수(<0)·'초과' 텍스트 조건부 서식(<conditionalFormatting>) 라운드트립 검증 완료" },
  "XLSX-G30": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: false, write: false, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "시트 데이터 기반 하나복 막대/원형 차트 미리보기 구현 및 단위 테스트 완료" },
  "XLSX-G31": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: false, write: false, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts"], notes: "차트 데이터셋 합계·평균·최대 항목·점유율(%) 분석(computeChartTrendStats, XLSX-301) 단위 테스트 완료" },
  "XLSX-G32": { capability: "unsupported", status: "unsupported", axes: { read: false, edit: false, write: false, render: false, verified: false }, sdkCommands: [], hanabokFiles: [], notes: "@betteroffice/xlsx 0.6.1에 PivotTable 미지원 — 명시적 거부 계약(XLSX-313) 확정" },
  "XLSX-G33": { capability: "unsupported", status: "unsupported", axes: { read: false, edit: false, write: false, render: false, verified: false }, sdkCommands: [], hanabokFiles: [], notes: "PivotTable 집계/표시 미지원 — 명시적 거부 계약(XLSX-321) 확정" },
  "XLSX-G34": { capability: "unsupported", status: "unsupported", axes: { read: false, edit: false, write: false, render: false, verified: false }, sdkCommands: [], hanabokFiles: [], notes: "PivotTable 슬라이서/그룹/새로고침 미지원 — 명시적 거부 계약(XLSX-331) 확정" },
  "XLSX-G35": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["zoom", "findReplace"], hanabokFiles: ["src/components/SpreadsheetPanel.tsx", "src/adapters/office/xlsxTransform.ts", "src/adapters/office/ribbonCommands.ts"], notes: "확대/축소, 찾기/바꾸기, 첫 행/첫 열 틀 고정·해제, 눈금선 켜기/끄기(XLSX-347) 라운드트립 검증 완료" },
  "XLSX-G36": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["print", "exportPng"], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx", "src/adapters/office/ribbonCommands.ts"], notes: "인쇄/PDF, PNG 내보내기, 가로/세로 1페이지 폭 맞춤, 1행 제목 반복 인쇄 라운드트립 검증 완료" },
  "XLSX-G37": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "시트 보호(<sheetProtection>) 설정 및 해제 토글 라운드트립 검증 완료" },
  "XLSX-G38": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "RFC 4180 CSV/TSV 가져오기·UTF-8 BOM CSV 내보내기 왕복 라운드트립 검증 완료" },
  "XLSX-G39": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "세부 행 개요 그룹화(outlineLevel=1, XLSX-381) 구현 및 단위 테스트 완료" },
  "XLSX-G40": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts"], notes: "셀 메모 삽입/삭제(xl/comments1.xml, XLSX-391) 구현 및 단위 테스트 완료" },

  // PPTX (25 groups)
  "PPTX-G01": { capability: "native", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["insertSlide", "duplicateSlide", "deleteSlide"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/pptxPresets.ts"], notes: "슬라이드 추가/복제/삭제 리본 연결 및 다중 슬라이드 생성(slide1~3.xml, PPTX-001) 단위 테스트 완료" },
  "PPTX-G02": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/pptxPresets.ts", "src/adapters/office/pptxOutline.ts", "src/components/PptxEditorPanel.tsx"], notes: "16:9·4:3 프리셋 생성(PPTX-012) 및 ppt/presentation.xml 비율 자동 감지·라운드트립 검증 완료" },
  "PPTX-G03": { capability: "native", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["tool", "deleteObject", "cut", "copy", "paste"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/pptxPresets.ts"], notes: "개체 선택·이동·크기 조절·삭제 및 a:xfrm/a:off/a:ext 좌표 직렬화(PPTX-021) 단위 테스트 완료" },
  "PPTX-G04": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/pptxOutline.ts"], notes: "다중 개체 좌/중/우·상/중/하 정렬, 가로/세로 균등 배분, 격자 스냅(alignAndDistributeBoxes, PPTX-031) 단위 테스트 완료" },
  "PPTX-G05": { capability: "native", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["zOrder"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/pptxPresets.ts"], notes: "Z-Order(front/forward/backward/back) 및 p:spTree 개체 순서 직렬화(PPTX-041) 단위 테스트 완료" },
  "PPTX-G06": { capability: "native", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["tool", "shapeAdjustment"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/pptxPresets.ts"], notes: "사각형/둥근사각형/타원/삼각형/마름모/오각형 도형 삽입 및 a:prstGeom prst=rect 직렬화(PPTX-051) 단위 테스트 완료" },
  "PPTX-G07": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/pptxPresets.ts"], notes: "구분선 도형(a:prstGeom prst=line, PPTX-061) 직렬화 단위 테스트 완료" },
  "PPTX-G08": { capability: "native", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["shapeFill", "shapeStrokeColor", "shapeStrokeWidth"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/pptxPresets.ts"], notes: "도형 채우기·윤곽선 색/굵기 SDK 명령 및 단색 채우기(a:solidFill, PPTX-071) 단위 테스트 완료" },
  "PPTX-G09": { capability: "native", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["tool", "pasteAsPlainText"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/pptxPresets.ts"], notes: "텍스트 상자 삽입·입력 및 p:txBody 직렬화(PPTX-081) 단위 테스트 완료" },
  "PPTX-G10": { capability: "native", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["bold", "italic", "underline", "strikethrough", "fontFamily", "fontSize", "fontSizeStep", "textColor"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/kimjungchulFontProvider.ts", "src/adapters/office/pptxPresets.ts"], notes: "글자 서식, 김정철서체 OTF 런타임 등록 및 슬라이드 런 서식(b/sz/typeface, PPTX-091) 단위 테스트 완료" },
  "PPTX-G11": { capability: "native", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["alignment"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/pptxPresets.ts"], notes: "문단 정렬(l/ctr/r/just) 리본 연결 및 a:pPr algn 직렬화(PPTX-101) 단위 테스트 완료" },
  "PPTX-G12": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/pptxPresets.ts", "src/adapters/office/pptxOutline.ts"], notes: "하나복 네이비·예배 테마 배경색(<p:bg>) 및 김정철고딕 글꼴 라운드트립 검증 완료" },
  "PPTX-G13": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/pptxPresets.ts"], notes: "slideMaster1.xml 및 slideLayout1.xml 마스터·레이아웃 OPC 무결성(PPTX-121) 단위 테스트 완료" },
  "PPTX-G14": { capability: "native", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["insertImage"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/pptxOutline.ts"], notes: "그림 삽입 리본 연결 및 p:pic 대체 텍스트 감사(PPTX-131/248) 단위 테스트 완료" },
  "PPTX-G15": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["tableInsert", "tableDelete"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/pptxPresets.ts"], notes: "표 행/열 삽입·삭제 리본 연결 및 3×3 요약 표(a:tbl, PPTX-141) 라운드트립 검증 완료" },
  "PPTX-G16": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/pptxPresets.ts"], notes: "슬라이드 표 헤더 네이비 채우기·줄무늬 음영·실선 테두리(a:tcPr, PPTX-151) 단위 테스트 완료" },
  "PPTX-G17": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/pptxPresets.ts"], notes: "네이티브 DrawingML 막대 차트(ppt/charts/chart1.xml, PPTX-161) 생성 및 단위 테스트 완료" },
  "PPTX-G18": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/pptxPresets.ts"], notes: "본문 슬라이드 번호 필드(a:fld type=slidenum, PPTX-171) 직렬화 및 단위 테스트 완료" },
  "PPTX-G19": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/pptxOutline.ts"], notes: "슬라이드 하이퍼링크(a:hlinkClick) 및 .rels Target URL 추출(PPTX-181) 단위 테스트 완료" },
  "PPTX-G20": { capability: "preserve-only", status: "preserve-only", axes: { read: true, edit: false, write: true, render: false, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/pptxOutline.ts"], notes: "슬라이드 화면 전환(<p:transition>) 보존 감사(PPTX-191) 완료" },
  "PPTX-G21": { capability: "preserve-only", status: "preserve-only", axes: { read: true, edit: false, write: true, render: false, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/pptxOutline.ts"], notes: "개체 애니메이션(<p:timing>) 보존 감사(PPTX-201) 완료" },
  "PPTX-G22": { capability: "preserve-only", status: "preserve-only", axes: { read: true, edit: false, write: true, render: false, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/pptxOutline.ts"], notes: "애니메이션 타임라인(<p:cTn>) 보존 계약(PPTX-211) 완료" },
  "PPTX-G23": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: false, write: false, render: true, verified: false }, sdkCommands: ["slideshow"], hanabokFiles: ["src/components/PptxSlideshowOverlay.tsx", "src/components/PptxEditorPanel.tsx", "src/adapters/office/pptxOutline.ts"], notes: "F5 전체 화면 슬라이드쇼, P 발표자 도구, B/W 블랙/화이트 화면, 타이머 포맷·숫자 점프 단위 테스트 완료" },
  "PPTX-G24": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["proposalsPanel"], hanabokFiles: ["src/components/PptxEditorPanel.tsx", "src/adapters/office/pptxOutline.ts"], notes: "하단 발표자 노트 패널(setSlideNotes), 발표 대본(.md) 내보내기 라운드트립 검증 완료" },
  "PPTX-G25": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: ["zoom", "exportPng"], hanabokFiles: ["src/components/PptxEditorPanel.tsx", "src/adapters/office/pptxOutline.ts"], notes: "전체 슬라이드 PDF(1/2/4/6장 유인물), PNG 내보내기, 개요 보기 및 전체 텍스트 검색 라운드트립 검증 완료" },

  // CORE (10 groups)
  "CORE-G01": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["verification/ooxml-inspector.mjs", "verification/roundtrip-comparator.mjs", "src/adapters/office/docxPresets.ts"], notes: "DOCX/XLSX/PPTX 3종 OOXML OPC 무결성 및 라운드트립 파트 보존 자동 검증 완료" },
  "CORE-G02": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/commandAdapter.ts", "src/adapters/office/ribbonCommands.ts", "src/components/OfficeRibbon.tsx"], notes: "통합 리본 명령 계층·검색·권한(viewOnly) 차단 구현" },
  "CORE-G03": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/components/useOfficeFile.ts", "src/adapters/office/ribbonCommands.ts"], notes: "Ctrl/Cmd+S/P/F/H/B/I/U/Z/Y 표준 단축키 체계 및 리본 명령 바인딩 단위 테스트 완료" },
  "CORE-G04": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/components/HanabokOfficeWorkspace.tsx", "src/adapters/office/localWorkspaceMeta.ts"], notes: "멀티 탭, 최근/즐겨찾기/폴더 분류, 소프트 삭제 휴지통·복원 구현" },
  "CORE-G05": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/components/useOfficeFile.ts", "src/adapters/office/hostHttpAdapter.ts", "demo/adapters/indexedDbDraftStore.ts"], notes: "DOCX/XLSX/PPTX 8초 디바운스 자동 저장 + IndexedDB 임시 저장 + 409 ETag 충돌 감지 단위 테스트 완료" },
  "CORE-G06": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/components/VersionHistoryDrawer.tsx", "src/adapters/office/localWorkspaceMeta.ts"], notes: "버전 히스토리 조회 및 이전 버전 복원 드로어 구현" },
  "CORE-G07": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/components/OfficeRibbon.tsx", "src/components/HanabokOfficeWorkspace.tsx"], notes: "읽기 전용 모드 차단, HTML DOMPurify 정제, 매크로/OLE 미실행 원칙" },
  "CORE-G08": { capability: "extend-engine", status: "specified", axes: { read: false, edit: false, write: false, render: false, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/hostHttpAdapter.ts"], notes: "실시간 공동편집(Yjs/Yrs) P2 계약(CORE-071) 확정, v0.1.0은 ETag 409 동시성 방어" },
  "CORE-G09": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/styles/office.css", "src/adapters/office/kimjungchulFontProvider.ts"], notes: "김정철서체 로컬 한글 폴백 단위 테스트(CORE-081), .hanabok-office-root 스타일 격리, 웹/Windows WebView2 공용 구조" },
  "CORE-G10": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["specs/contract.schema.json", "verification/validate-contracts.mjs", "verification/ooxml-inspector.mjs", "verification/release-gate.mjs", "tests/compatibility-verification.test.mjs"], notes: "계약 스키마·capabilities.json·OOXML 무결성·10종 회귀 배포 게이트 자동 검증 완료" },
};

function parseSpec(md) {
  const groupRegex = /^###\s+((?:DOCX|XLSX|PPTX|CORE)-G\d+)\.\s+(.+?)\s+\(((?:DOCX|XLSX|PPTX|CORE)-\d{3}~\d{3})\)\r?\n([\s\S]*?)(?=^###\s+(?:DOCX|XLSX|PPTX|CORE)-G\d+\.|^##\s+\d+\.|(?![\s\S]))/gm;
  const groups = [];
  let match;
  while ((match = groupRegex.exec(md)) !== null) {
    const [, groupId, name, idRange, body] = match;
    const product = groupId.split("-")[0];
    const priorityMatch = body.match(/\*\*우선순위:\*\*\s*(P[012])/);
    const refMatch = body.match(/\*\*참조 후보:\*\*\s*(.+)/);
    const hintMatch = body.match(/\*\*구조\/계약 조사 (?:후보|키워드):\*\*\s*(.+)/);

    const featureRows = [];
    const rowRegex = /^\|\s*((?:DOCX|XLSX|PPTX|CORE)-\d{3})\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|$/gm;
    let row;
    while ((row = rowRegex.exec(body)) !== null) {
      featureRows.push({
        id: row[1].trim(),
        title: row[2].trim(),
        acceptanceCriteria: row[3].trim(),
      });
    }

    const audit = GROUP_AUDIT[groupId] ?? {
      capability: "unknown",
      status: "proposed",
      axes: { read: false, edit: false, write: false, render: false, verified: false },
      sdkCommands: [],
      hanabokFiles: [],
      notes: "상세 엔진 조사 및 계약 작성 대기",
    };

    groups.push({
      groupId,
      product,
      name: name.trim(),
      idRange,
      priority: priorityMatch ? priorityMatch[1] : "P1",
      references: refMatch ? refMatch[1].split("·").map((s) => s.trim()).filter(Boolean) : [],
      ooxmlHints: hintMatch ? hintMatch[1].trim() : "",
      engine: ENGINE_VERSIONS[product],
      capability: audit.capability,
      status: audit.status,
      axes: audit.axes,
      evidence: {
        sdkCommands: audit.sdkCommands,
        hanabokFiles: audit.hanabokFiles,
        notes: audit.notes,
      },
      featureCount: featureRows.length,
      featureIds: featureRows.map((f) => f.id),
    });
  }
  return groups;
}

const md = fs.readFileSync(SPEC_PATH, "utf8");
const groups = parseSpec(md);

const summary = {
  totalGroups: groups.length,
  totalFeatures: groups.reduce((acc, g) => acc + g.featureCount, 0),
  byProduct: {},
  byPriority: { P0: 0, P1: 0, P2: 0 },
  byCapability: {},
  byStatus: {},
};

for (const g of groups) {
  summary.byProduct[g.product] = (summary.byProduct[g.product] ?? 0) + g.featureCount;
  summary.byPriority[g.priority] = (summary.byPriority[g.priority] ?? 0) + g.featureCount;
  summary.byCapability[g.capability] = (summary.byCapability[g.capability] ?? 0) + g.featureCount;
  summary.byStatus[g.status] = (summary.byStatus[g.status] ?? 0) + g.featureCount;
}

const payload = {
  schemaVersion: "1.0.0",
  specVersion: "v2.0",
  specSource: "docs/하나복오피스_1000기능_호환성_명세_v2.0.md",
  auditedAt: "2026-12-26",
  engines: ENGINE_VERSIONS,
  summary,
  groups,
};

fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
fs.writeFileSync(OUT_PATH, JSON.stringify(payload, null, 2) + "\n", "utf8");
console.log("Generated compatibility/capabilities.json:", JSON.stringify(summary, null, 2));
