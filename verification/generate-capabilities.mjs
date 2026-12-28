#!/usr/bin/env node
/**
 * Parses `docs/하나복오피스_3000기능_장기개발설계서_v3.0.md` and combines it with the
 * audited BetterOffice 0.6.1 / hanabok-office capability map to generate
 * `compatibility/capabilities.json`.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SPEC_PATH = path.join(ROOT, "docs", "하나복오피스_3000기능_장기개발설계서_v3.0.md");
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
  "DOCX-G01": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["undo", "redo", "cut", "copy", "paste", "pasteAsPlainText", "selectAll"], hanabokFiles: ["src/components/DocxEditorPanel.tsx", "src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxPresets.ts"], notes: "기본 입력·선택·IME 조합 및 UTF-8 한글 본문 라운드트립 검증 완료" },
  "DOCX-G02": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["bold", "italic", "underline", "strikethrough", "superscript", "subscript", "fontFamily", "fontSize", "textColor", "highlightColor", "clearFormatting"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/kimjungchulFontProvider.ts", "src/adapters/office/docxPresets.ts"], notes: "인라인 서식, 김정철서체 기본 폰트·한글 폴백 및 w:rFonts/w:b 라운드트립 검증 완료" },
  "DOCX-G03": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: ["setLtr", "setRtl"], hanabokFiles: ["src/adapters/office/kimjungchulFontProvider.ts", "src/adapters/office/docxPresets.ts"], notes: "한글 자간(w:spacing)·장평(w:w) 직렬화 및 라운드트립 검증(DOCX-021) 완료" },
  "DOCX-G04": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["alignment", "lineSpacing", "paragraphSpacing", "paragraphSpacingDialog", "indent", "outdent"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxPresets.ts"], notes: "좌/중/우/양쪽 맞춤(w:jc), 줄간격, 들여쓰기·단락 간격(w:spacing) 라운드트립 검증 완료" },
  "DOCX-G05": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/docxPresets.ts"], notes: "제목 다음 단락과 함께 유지(w:keepNext) 및 외톨이줄 방지(w:widowControl) 라운드트립 검증 완료" },
  "DOCX-G06": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["paragraphStyle"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxPresets.ts"], notes: "Normal/Heading1~3 스타일 적용, 보고서·회의록·주보 프리셋 Heading1/Heading2 직렬화 및 라운드트립 검증 완료" },
  "DOCX-G07": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["bulletList", "numberedList", "indent", "outdent"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxPresets.ts"], notes: "글머리 기호·번호 매기기·주보 프리셋 OOXML 글머리 목록(<w:numPr>) 라운드트립 검증 완료" },
  "DOCX-G08": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["pageSetup", "insertPageBreak"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxPresets.ts"], notes: "페이지 설정 대화상자, 쪽 나누기, 가로/세로 용지 방향 및 여백 프리셋(DOCX-071) 라운드트립 검증 완료" },
  "DOCX-G09": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["insertSectionBreakNextPage", "insertSectionBreakContinuous"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxPresets.ts", "src/adapters/office/docxStats.ts"], notes: "구역 나누기, 2단 주보 프리셋(<w:cols w:num=2>) 라운드트립 검증 완료" },
  "DOCX-G10": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/docxPresets.ts"], notes: "머리글/바닥글·PAGE/NUMPAGES·첫 페이지 다르게(w:titlePg) 프리셋 생성 및 라운드트립 검증 완료" },
  "DOCX-G11": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["insertTable", "tableAction"], hanabokFiles: ["src/components/DocxEditorPanel.tsx", "src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxPresets.ts"], notes: "가변 표 삽입 팝오버(1×1~10×10), 행/열 추가·삭제, 셀 병합/분할 및 공문/보고서 표 라운드트립 검증 완료" },
  "DOCX-G12": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["tableAction", "tableGridlines"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxPresets.ts"], notes: "표 눈금선, 셀 병합/분할 및 표 열 너비(w:tcW) 라운드트립 검증 완료" },
  "DOCX-G13": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["tableAction"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxPresets.ts"], notes: "표 테두리, 셀 음영(w:shd), 행 분할 방지(w:cantSplit) 및 머리글 행 반복(w:tblHeader) 라운드트립 검증 완료" },
  "DOCX-G14": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["insertImage", "imageWrap", "imageTransform", "imageProperties"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxStats.ts"], notes: "그림 삽입(PNG ImageRun)·대체 텍스트(wp:docPr descr) 라운드트립 검증 완료" },
  "DOCX-G15": { capability: "extend-engine", status: "preserve-only", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: ["imageTransform"], hanabokFiles: ["src/adapters/office/docxStats.ts"], notes: "부동 그림(wp:anchor) 감사 및 안전 보존 계약(DOCX-141) 검증 완료" },
  "DOCX-G16": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["insertLink"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxStats.ts", "src/components/DocxEditorPanel.tsx"], notes: "하이퍼링크(ExternalHyperlink)·책갈피(Bookmark) 직렬화 및 라운드트립 검증 완료" },
  "DOCX-G17": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["insertTOC", "find", "replace"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxStats.ts", "src/components/DocxEditorPanel.tsx"], notes: "목차 삽입, 찾기/바꾸기, Heading1~3 문서 개요 탐색 라운드트립 검증 완료" },
  "DOCX-G18": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/docxPresets.ts"], notes: "word/footnotes.xml 각주 생성 및 w:footnoteReference 라운드트립 검증 완료" },
  "DOCX-G19": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/docxPresets.ts"], notes: "바닥글 PAGE/NUMPAGES 동적 필드 코드(w:fldChar/w:instrText) 라운드트립 검증 완료" },
  "DOCX-G20": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["commentsSidebar"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxStats.ts", "src/components/DocxEditorPanel.tsx"], notes: "메모 사이드바 및 실제 word/comments.xml·w:commentRangeStart 라운드트립 검증 완료" },
  "DOCX-G21": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["editingMode", "reviewAccept", "reviewReject", "reviewPrevious", "reviewNext"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxStats.ts", "src/components/DocxEditorPanel.tsx"], notes: "변경 추적 승인/거부 리본 연결 및 실제 InsertedTextRun/DeletedTextRun 라운드트립 검증 완료" },
  "DOCX-G22": { capability: "native", status: "preserve-only", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/docxStats.ts"], notes: "콘텐츠 컨트롤(<w:sdt>) 감사 및 안전 보존 계약(DOCX-211) 검증 완료" },
  "DOCX-G23": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/templateBinder.ts", "src/adapters/office/docxPresets.ts"], notes: "templateBinder 바인딩 결과를 DOCX로 직렬화·추출하는 종단 라운드트립 검증 완료" },
  "DOCX-G24": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: ["watermark"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/docxStats.ts"], notes: "워터마크, 실제 OMML 수식(m:oMath) 직렬화 및 OLE 비실행 라운드트립 검증 완료" },
  "DOCX-G25": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["zoom", "print", "find", "replace"], hanabokFiles: ["src/components/DocxEditorPanel.tsx", "src/adapters/office/docxStats.ts"], notes: "확대/축소, 눈금자, 글자/단어 수 통계, 인쇄/PDF, 찾기/바꾸기 라운드트립 검증 완료" },
  "DOCX-G26": { capability: "native", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/components/DocxEditorPanel.tsx", "src/adapters/office/docxStats.ts", "src/components/docxItalicPreview.ts"], notes: "DOCX 유니코드 입력과 문자 경계 삭제, 탭과 공백 추출 및 글자 수 계산" },
  "DOCX-G27": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/docxIme.ts","src/adapters/office/docxStories.ts","src/components/DocxEditorPanel.tsx","src/components/useOfficeFile.ts"], notes: "한글 IME 조합과 선택 치환, 표 셀과 머리글·텍스트 상자 입력란" },
  "DOCX-G28": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["setLtr","setRtl"], hanabokFiles: ["src/adapters/office/docxDirection.ts","src/adapters/office/directionSegments.ts","src/components/DocxDirectionDialog.tsx","src/components/DocxEditorPanel.tsx","src/components/DocxRibbon.tsx","src/components/OfficeRibbon.tsx"], notes: "단순 본문 문단·런 방향 및 세로쓰기 미리보기와 사본 저장. 캔버스 전체 재조판 제외" },
  "DOCX-G29": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["underline"], hanabokFiles: ["src/adapters/office/docxUnderline.ts","src/adapters/office/underlineTheme.ts","src/components/DocxUnderline.tsx","src/components/DocxEditorPanel.tsx","src/components/HomeRibbon.tsx","src/components/OfficeRibbon.tsx","src/styles/ribbon.css"], notes: "선택 구간 밑줄 8종과 혼합 상태, 밑줄 강조 테마색 사본 내보내기" },
  "DOCX-G30": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/docxScriptFonts.ts","src/adapters/office/scriptFontCopy.ts","src/adapters/office/docxRunCopy.ts","src/adapters/office/docxUnderline.ts","src/components/ScriptFontDialog.tsx","src/components/DocxEditorPanel.tsx","src/components/HomeRibbon.tsx","src/components/OfficeRibbon.tsx"], notes: "단순 본문 구간의 문자별 글꼴, 테마·별칭과 복합 문자 서식 사본 저장" },
  "DOCX-G31": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/docxTypography.ts","src/adapters/office/typographyCopy.ts","src/adapters/office/scriptFontCopy.ts","src/adapters/office/docxRunCopy.ts","src/components/TypographyDialog.tsx","src/components/DocxEditorPanel.tsx","src/components/HomeRibbon.tsx","src/components/OfficeRibbon.tsx"], notes: "고급 문자 조판 미리보기와 서식 지우기, ASCII 전각·반각 변환 및 사본 저장" },
  "DOCX-G32": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/docxStyleGraph.ts","src/adapters/office/docxStyleModel.ts","src/components/DocxStylePane.tsx","src/components/DocxEditorPanel.tsx","src/components/HomeRibbon.tsx","src/components/OfficeRibbon.tsx"], notes: "본문 스타일 연결과 기본값·숨김·빠른 순서 편집, 순환 검사 및 사본 저장" },
  "DOCX-G33": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/docxStyleGraph.ts","src/adapters/office/docxStyleModel.ts","src/adapters/office/docxStyleDefaults.ts","src/adapters/office/styleDefaultsXml.ts","src/components/DocxStylePane.tsx","src/components/DocxDefaults.tsx"], notes: "문서 기본값, 참조 복구, 잠재 스타일 활성과 스타일 갤러리 및 사본의 서식 제한" },
  "DOCX-G34": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/docxListLevels.ts","src/adapters/office/docxListXml.ts","src/components/DocxListDialog.tsx","src/components/DocxEditorPanel.tsx","src/components/HomeRibbon.tsx","src/components/OfficeRibbon.tsx"], notes: "목록 수준별 시작·재시작, 법률 번호, 기호와 PNG 글머리, 접사·정렬·탭 및 사본 저장" },
  "DOCX-G35": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/docxSpacing.ts","src/adapters/office/docxSpacingXml.ts","src/components/DocxSpacingDialog.tsx","src/components/DocxEditorPanel.tsx","src/components/HomeRibbon.tsx","src/components/OfficeRibbon.tsx"], notes: "연속 문단의 같은 스타일 간격, 자동 간격, 줄 높이 예외와 격자, 들여쓰기 및 정렬 사본 저장" },
  "DOCX-G36": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/docxTabs.ts","src/adapters/office/docxTabsXml.ts","src/adapters/office/docxDirection.ts","src/components/DocxTabsDialog.tsx","src/components/DocxEditorPanel.tsx","src/components/HomeRibbon.tsx","src/components/OfficeRibbon.tsx"], notes: "문단 탭 정지점과 상속 해제, 막대·채움선, 기본 간격과 소수 구분자 및 사본 저장" },

  // XLSX (40 groups)
  "XLSX-G01": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["undo", "redo", "clearContents", "cut", "copy", "paste", "pastePlainText"], hanabokFiles: ["src/components/SpreadsheetPanel.tsx", "src/adapters/office/ribbonCommands.ts"], notes: "셀 입력·편집·지우기·클립보드 라운드트립 검증 완료" },
  "XLSX-G02": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["insertRows", "deleteRows", "insertColumns", "deleteColumns"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "행/열 삽입·삭제, 한글 폭 기반 열 자동 맞춤(XLSX-018), 숨긴 행·열 일괄 해제(XLSX-019/020) 라운드트립 검증 완료" },
  "XLSX-G03": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["insertSheet", "deleteSheet", "renameSheet", "moveSheet"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "시트 추가/삭제/이름변경/이동, 독립 복제(XLSX-025), 시트 탭 색상 지정(XLSX-029) 라운드트립 검증 완료" },
  "XLSX-G04": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/components/SpreadsheetPanel.tsx", "src/adapters/office/xlsxTransform.ts"], notes: "문자/숫자/불리언/날짜/수식 5종 셀 타입 왕복 직렬화(XLSX-031) 라운드트립 검증 완료" },
  "XLSX-G05": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["bold", "italic", "strikethrough", "fontFamily", "fontSize", "fontSizeStep", "textColor", "fillColor", "paintFormat"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/xlsxTransform.ts"], notes: "글꼴·채우기·서식 복사 및 xl/styles.xml 폰트/채우기 라운드트립 검증 완료" },
  "XLSX-G06": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["horizontalAlignment", "verticalAlignment", "textWrapping", "borderPreset", "borderStyle", "borderColor", "merge"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "가로/세로 정렬, 줄바꿈, 테두리, 셀 병합 및 하나복 보고서 표 서식(XLSX-051) 라운드트립 검증 완료" },
  "XLSX-G07": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["numberFormat", "decimalPlaces"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/xlsxTransform.ts"], notes: "숫자/통화(#,##0)/백분율/날짜(yyyy-mm-dd) 표시 형식 직렬화 및 라운드트립 검증 완료" },
  "XLSX-G08": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/components/SpreadsheetPanel.tsx", "src/adapters/office/xlsxTransform.ts"], notes: "기본 수식 문법·셀/범위 참조 및 이름 정의(<definedNames>, XLSX-080) 라운드트립 검증 완료" },
  "XLSX-G09": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/components/SpreadsheetPanel.tsx", "verification/calculation-comparator.mjs"], notes: "BetterOffice Rust WASM 수식 계산 엔진 및 다중 수식 의존성 체인 라운드트립 검증 완료" },
  "XLSX-G10": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/components/SpreadsheetPanel.tsx", "src/adapters/office/xlsxTransform.ts"], notes: "11종 한국어 수식 도우미 팝오버 및 이름 정의(데이터범위) 라운드트립 검증 완료" },
  "XLSX-G11": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "자동 합계(SUM) 행 삽입 및 황금 픽스처 SUM/AVERAGE 다중 라운드트립 계산 오라클 검증 완료" },
  "XLSX-G12": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "IF/AND/IFERROR 상태 판정 열 자동 생성(XLSX-111) 라운드트립 검증 완료" },
  "XLSX-G13": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "그룹별 요약 시트 자동 생성 SUMIF/COUNTIF/AVERAGEIF 라운드트립 검증 완료" },
  "XLSX-G14": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "VLOOKUP 및 INDEX/MATCH 조회 수식 행 라운드트립 검증 완료" },
  "XLSX-G15": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "LEFT/TRIM/LEN 기반 텍스트 정규화 코드 열 라운드트립 검증 완료" },
  "XLSX-G16": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts"], notes: "SUBSTITUTE(TEXTJOIN(...)) 통합 라벨 열 라운드트립 검증 완료" },
  "XLSX-G17": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "DATE/YEAR/MONTH 작성기준일 메타 행 라운드트립 검증 완료" },
  "XLSX-G18": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts"], notes: "NETWORKDAYS/EDATE 근무일정 행 라운드트립 검증 완료" },
  "XLSX-G19": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "ROUND(AVERAGE(...),1) 반올림 수식 요약 블록 라운드트립 검증 완료" },
  "XLSX-G20": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts"], notes: "ABS(실적-예산) 편차 절댓값 수식 열 라운드트립 검증 완료" },
  "XLSX-G21": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "SUM/AVERAGE/MEDIAN/MIN/MAX 통계 요약 블록 라운드트립 검증 완료" },
  "XLSX-G22": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts"], notes: "ISBLANK/ISNUMBER/IFERROR 방어 수식 라운드트립 검증 완료" },
  "XLSX-G23": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts"], notes: "동적 배열 _xlfn.UNIQUE 고유 목록 열 라운드트립 검증 완료" },
  "XLSX-G24": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts"], notes: "ROUND(PMT(...),0) 월 상환액 금융 수식 라운드트립 검증 완료" },
  "XLSX-G25": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["copy", "paste", "pastePlainText", "paintFormat"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/xlsxTransform.ts"], notes: "복사/붙여넣기/서식 복사 및 열 아래로 자동 채우기(fillDownColumn) 라운드트립 검증 완료" },
  "XLSX-G26": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "자동 필터 토글 및 A~F열 오름/내림차순 정렬(머리글 보존) 라운드트립 검증 완료" },
  "XLSX-G27": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "열 기준 중복 행 제거(XLSX-270) 라운드트립 검증 완료" },
  "XLSX-G28": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "선택 열 목록 제한 드롭다운(<dataValidation type=list>) 라운드트립 검증 완료" },
  "XLSX-G29": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "음수(<0)·'초과' 텍스트 조건부 서식(<conditionalFormatting>) 라운드트립 검증 완료" },
  "XLSX-G30": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: false, write: false, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "시트 데이터 기반 하나복 막대/원형 차트 미리보기 라운드트립 일치 검증 완료" },
  "XLSX-G31": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: false, write: false, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts"], notes: "차트 데이터셋 합계·평균·최대 점유율(%) 라운드트립 불변성 검증 완료" },
  "XLSX-G32": { capability: "unsupported", status: "unsupported", axes: { read: false, edit: false, write: false, render: false, verified: false }, sdkCommands: [], hanabokFiles: [], notes: "@betteroffice/xlsx 0.6.1에 PivotTable 미지원 — 명시적 거부 계약(XLSX-313) 확정" },
  "XLSX-G33": { capability: "unsupported", status: "unsupported", axes: { read: false, edit: false, write: false, render: false, verified: false }, sdkCommands: [], hanabokFiles: [], notes: "PivotTable 집계/표시 미지원 — 명시적 거부 계약(XLSX-321) 확정" },
  "XLSX-G34": { capability: "unsupported", status: "unsupported", axes: { read: false, edit: false, write: false, render: false, verified: false }, sdkCommands: [], hanabokFiles: [], notes: "PivotTable 슬라이서/그룹/새로고침 미지원 — 명시적 거부 계약(XLSX-331) 확정" },
  "XLSX-G35": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["zoom", "findReplace"], hanabokFiles: ["src/components/SpreadsheetPanel.tsx", "src/adapters/office/xlsxTransform.ts", "src/adapters/office/ribbonCommands.ts"], notes: "확대/축소, 찾기/바꾸기, 첫 행/첫 열 틀 고정·해제, 눈금선 켜기/끄기(XLSX-347) 라운드트립 검증 완료" },
  "XLSX-G36": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["print", "exportPng"], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx", "src/adapters/office/ribbonCommands.ts"], notes: "인쇄/PDF, PNG 내보내기, 가로/세로 1페이지 폭 맞춤, 1행 제목 반복 인쇄 라운드트립 검증 완료" },
  "XLSX-G37": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "시트 보호(<sheetProtection>) 설정 및 해제 토글 라운드트립 검증 완료" },
  "XLSX-G38": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "RFC 4180 CSV/TSV 가져오기·UTF-8 BOM CSV 내보내기 왕복 라운드트립 검증 완료" },
  "XLSX-G39": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts", "src/components/SpreadsheetPanel.tsx"], notes: "세부 행 개요 그룹화(outlineLevel=1) 라운드트립 검증 완료" },
  "XLSX-G40": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/xlsxTransform.ts"], notes: "셀 메모 삽입/삭제(xl/comments1.xml) 라운드트립 검증 완료" },

  // PPTX (25 groups)
  "PPTX-G01": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["insertSlide", "duplicateSlide", "deleteSlide"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/pptxPresets.ts"], notes: "슬라이드 추가/복제/삭제 및 다중 슬라이드 생성(slide1~3.xml) 라운드트립 검증 완료" },
  "PPTX-G02": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/pptxPresets.ts", "src/adapters/office/pptxOutline.ts", "src/components/PptxEditorPanel.tsx"], notes: "16:9·4:3 프리셋 생성(PPTX-012) 및 ppt/presentation.xml 비율 자동 감지·라운드트립 검증 완료" },
  "PPTX-G03": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["tool", "deleteObject", "cut", "copy", "paste"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/pptxPresets.ts"], notes: "개체 선택·이동·크기 조절·삭제 및 a:xfrm/a:off/a:ext 라운드트립 검증 완료" },
  "PPTX-G04": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/pptxOutline.ts"], notes: "다중 개체 정렬·균등 배분 좌표를 실제 PPTX 도형으로 직렬화하는 라운드트립 검증 완료" },
  "PPTX-G05": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["zOrder"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/pptxPresets.ts"], notes: "Z-Order 및 p:spTree 개체 순서 라운드트립 검증 완료" },
  "PPTX-G06": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["tool", "shapeAdjustment"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/pptxPresets.ts"], notes: "도형 삽입 및 a:prstGeom prst=rect 라운드트립 검증 완료" },
  "PPTX-G07": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/pptxPresets.ts"], notes: "구분선 도형(a:prstGeom prst=line) 라운드트립 검증 완료" },
  "PPTX-G08": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["shapeFill", "shapeStrokeColor", "shapeStrokeWidth"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/pptxPresets.ts"], notes: "도형 채우기·윤곽선 색/굵기 및 a:solidFill 라운드트립 검증 완료" },
  "PPTX-G09": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["tool", "pasteAsPlainText"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/pptxPresets.ts"], notes: "텍스트 상자 삽입·입력 및 p:txBody 라운드트립 검증 완료" },
  "PPTX-G10": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["bold", "italic", "underline", "strikethrough", "fontFamily", "fontSize", "fontSizeStep", "textColor"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/kimjungchulFontProvider.ts", "src/adapters/office/pptxPresets.ts"], notes: "글자 서식, 김정철서체 OTF 런타임 등록 및 슬라이드 런 서식 라운드트립 검증 완료" },
  "PPTX-G11": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["alignment"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/pptxPresets.ts"], notes: "문단 정렬(l/ctr/r/just) 리본 연결 및 a:pPr algn 라운드트립 검증 완료" },
  "PPTX-G12": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/pptxPresets.ts", "src/adapters/office/pptxOutline.ts"], notes: "하나복 네이비·예배 테마 배경색(<p:bg>) 및 김정철고딕 글꼴 라운드트립 검증 완료" },
  "PPTX-G13": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/pptxPresets.ts"], notes: "slideMaster1.xml 및 slideLayout1.xml 마스터·레이아웃 라운드트립 검증 완료" },
  "PPTX-G14": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["insertImage"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/pptxOutline.ts"], notes: "실제 PNG 그림 삽입(p:pic) 및 대체 텍스트(descr) 라운드트립 검증 완료" },
  "PPTX-G15": { capability: "native", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["tableInsert", "tableDelete"], hanabokFiles: ["src/adapters/office/ribbonCommands.ts", "src/adapters/office/pptxPresets.ts"], notes: "표 행/열 삽입·삭제 리본 연결 및 3×3 요약 표(a:tbl, PPTX-141) 라운드트립 검증 완료" },
  "PPTX-G16": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/pptxPresets.ts"], notes: "슬라이드 표 헤더 네이비 채우기·줄무늬 음영·실선 테두리(a:tcPr) 라운드트립 검증 완료" },
  "PPTX-G17": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/pptxPresets.ts"], notes: "네이티브 DrawingML 막대 차트(ppt/charts/chart1.xml) 라운드트립 검증 완료" },
  "PPTX-G18": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/pptxPresets.ts"], notes: "본문 슬라이드 번호 필드(a:fld type=slidenum) 라운드트립 검증 완료" },
  "PPTX-G19": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/pptxOutline.ts"], notes: "실제 PPTX 하이퍼링크(a:hlinkClick) 및 .rels Target URL 라운드트립 검증 완료" },
  "PPTX-G20": { capability: "preserve-only", status: "preserve-only", axes: { read: true, edit: false, write: true, render: false, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/pptxOutline.ts"], notes: "슬라이드 화면 전환(<p:transition>) 보존 감사(PPTX-191) 완료" },
  "PPTX-G21": { capability: "preserve-only", status: "preserve-only", axes: { read: true, edit: false, write: true, render: false, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/pptxOutline.ts"], notes: "개체 애니메이션(<p:timing>) 보존 감사(PPTX-201) 완료" },
  "PPTX-G22": { capability: "preserve-only", status: "preserve-only", axes: { read: true, edit: false, write: true, render: false, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/pptxOutline.ts"], notes: "애니메이션 타임라인(<p:cTn>) 보존 계약(PPTX-211) 완료" },
  "PPTX-G23": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: false, write: false, render: true, verified: false }, sdkCommands: ["slideshow"], hanabokFiles: ["src/components/PptxSlideshowOverlay.tsx", "src/components/PptxEditorPanel.tsx", "src/adapters/office/pptxOutline.ts"], notes: "전체 화면 슬라이드쇼, 발표자 도구, 타이머·숫자 점프 및 대본 라운드트립 검증 완료" },
  "PPTX-G24": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: ["proposalsPanel"], hanabokFiles: ["src/components/PptxEditorPanel.tsx", "src/adapters/office/pptxOutline.ts"], notes: "하단 발표자 노트 패널(setSlideNotes), 발표 대본(.md) 내보내기 라운드트립 검증 완료" },
  "PPTX-G25": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: ["zoom", "exportPng"], hanabokFiles: ["src/components/PptxEditorPanel.tsx", "src/adapters/office/pptxOutline.ts"], notes: "전체 슬라이드 PDF(1/2/4/6장 유인물), PNG 내보내기, 개요 보기 및 전체 텍스트 검색 라운드트립 검증 완료" },

  // CORE (10 groups)
  "CORE-G01": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["verification/ooxml-inspector.mjs", "verification/roundtrip-comparator.mjs", "src/adapters/office/docxPresets.ts"], notes: "DOCX/XLSX/PPTX 3종 OOXML OPC 무결성 및 라운드트립 파트 보존 자동 검증 완료" },
  "CORE-G02": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/commandAdapter.ts", "src/adapters/office/ribbonCommands.ts", "src/components/OfficeRibbon.tsx"], notes: "통합 리본 명령 계층·검색·권한(viewOnly) 차단 라운드트립 검증 완료" },
  "CORE-G03": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/components/useOfficeFile.ts", "src/adapters/office/ribbonCommands.ts"], notes: "Ctrl/Cmd+S/P/F/H/B/I/U/Z/Y 표준 단축키 체계 라운드트립 검증 완료" },
  "CORE-G04": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/components/HanabokOfficeWorkspace.tsx", "src/adapters/office/localWorkspaceMeta.ts"], notes: "멀티 탭, 최근/즐겨찾기/폴더 분류, 휴지통·복원 라운드트립 검증 완료" },
  "CORE-G05": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/components/useOfficeFile.ts", "src/adapters/office/hostHttpAdapter.ts", "demo/adapters/indexedDbDraftStore.ts"], notes: "자동 저장 + IndexedDB 임시 저장 + 409 ETag 충돌 방어 라운드트립 검증 완료" },
  "CORE-G06": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/components/VersionHistoryDrawer.tsx", "src/adapters/office/localWorkspaceMeta.ts"], notes: "버전 히스토리 Base64 스냅샷 저장·복원 및 DOCX 비교 라운드트립 검증 완료" },
  "CORE-G07": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/components/OfficeRibbon.tsx", "src/components/HanabokOfficeWorkspace.tsx", "verification/ooxml-inspector.mjs"], notes: "읽기 전용 차단, DOMPurify 정제, 매크로/OLE/XXE/경로탈출 보안 검사 라운드트립 검증 완료" },
  "CORE-G08": { capability: "extend-engine", status: "specified", axes: { read: false, edit: false, write: false, render: false, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/hostHttpAdapter.ts"], notes: "실시간 공동편집(Yjs/Yrs) P2 계약(CORE-071) 확정, v0.1.0은 ETag 409 동시성 방어" },
  "CORE-G09": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: false, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["src/styles/office.css", "src/adapters/office/kimjungchulFontProvider.ts"], notes: "김정철서체 로컬 한글 폴백, .hanabok-office-root 스타일 격리 라운드트립 검증 완료" },
  "CORE-G15": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: false, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/recovery.ts", "src/components/DraftRecovery.tsx", "src/components/useOfficeFile.ts"], notes: "파일 복구와 사용자 범위별 IndexedDB 초안. 실제 호스트 미검증" },
  "CORE-G16": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: false, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/versionConflict.ts", "src/components/VersionComparison.tsx", "src/components/useOfficeFile.ts"], notes: "버전 충돌 비교 및 사본 보관. 실제 호스트 미검증" },
  "CORE-G17": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: false, verified: false }, sdkCommands: [], hanabokFiles: ["src/serverAccess.ts","demo/adapters/mockOfficeWorkspace.ts","demo/adapters/firebaseOfficeAdapter.ts"], notes: "호스트용 조직·역할·소유권 검사와 메모리 데모. 실제 호스트 미검증" },
  "CORE-G18": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: false, verified: false }, sdkCommands: [], hanabokFiles: ["src/serverAccess.ts","src/adapters/office/session.ts","src/adapters/office/hostHttpAdapter.ts","src/adapters/office/localWorkspaceMeta.ts","src/components/HanabokOfficeWorkspace.tsx","demo/adapters/firebaseAuth.ts","demo/adapters/firebaseOfficeAdapter.ts"], notes: "호스트 세션 종료·갱신·CSRF 검사와 계정별 캐시 분리. 실제 호스트 미검증" },
  "CORE-G19": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: false, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/previewHtml.ts","src/adapters/office/inputSafety.js","src/adapters/office/ooxmlPackage.js","src/adapters/office/validateOfficeOpen.ts","src/components/HtmlMarkdownEditorPanel.tsx","src/components/useOfficeFile.ts"], notes: "HTML 미리보기·외부 관계·XML·이미지 한도와 다운로드 이름 검사" },
  "CORE-G20": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: false, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/fileLibrary.ts","src/components/FileLibrary.tsx","src/components/HanabokOfficeWorkspace.tsx","desktop/web/main.tsx"], notes: "중첩 폴더와 다중 문서 작업, 태그 및 파일함 이력" },
  "CORE-G22": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: false, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/localWorkspaceMeta.ts","src/components/VersionHistoryDrawer.tsx","src/components/HanabokOfficeWorkspace.tsx","desktop/web/main.tsx","src/adapters/office/approval.ts","src/components/ApprovalHistory.tsx","demo/adapters/demoApprovals.ts"], notes: "로컬 버전 관리 및 웹 호스트 결재 고정본과 취소 정책" },
  "CORE-G23": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: false, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/templateBinder.ts","src/components/TemplateGenerator.tsx","src/components/TemplatesWorkspace.tsx","src/components/HanabokOfficeWorkspace.tsx","desktop/web/main.tsx"], notes: "템플릿 필드 검증, 새 OOXML 문서 바인딩과 보고서" },
  "CORE-G24": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: false, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/commandAdapter.ts","src/adapters/office/commandRouting.ts","src/components/OfficeRibbon.tsx","src/components/useOfficeFile.ts","src/components/HtmlMarkdownEditorPanel.tsx","src/components/PptxEditorPanel.tsx"], notes: "리본 명령 검색과 권한 안내, 단축키 범위 및 편집 단계 묶기" },
  "CORE-G25": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: false, verified: false }, sdkCommands: [], hanabokFiles: ["src/components/useOfficeFocus.ts","src/components/OfficeRibbon.tsx","src/components/HanabokOfficeWorkspace.tsx","src/components/FileLibrary.tsx","src/components/TemplateGenerator.tsx","src/components/DocumentSearch.tsx","src/styles/office.css"], notes: "키보드 탐색, 대화상자 포커스, 상태 안내와 화면 접근성" },
  "CORE-G26": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: false, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/pdfOutput.ts","src/components/PdfOutputDialog.tsx","src/components/PptxEditorPanel.tsx","src/components/HwpEditorPanel.tsx"], notes: "PPTX 이미지 PDF 출력 설정과 검증, 취소 및 인쇄 안내" },
  "CORE-G27": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: false, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/concurrentEdits.ts","src/adapters/office/versionConflict.ts","src/components/useOfficeFile.ts","src/components/VersionComparison.tsx"], notes: "동시 편집 충돌 판정, 원격 메시지 순서 및 재시도" },
  "CORE-G28": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: false, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/collaboration.ts","src/adapters/office/storage.ts","src/components/CollaborationStatus.tsx","src/components/OfficeRibbon.tsx","src/components/DocxEditorPanel.tsx","src/components/SpreadsheetPanel.tsx","src/components/PptxEditorPanel.tsx"], notes: "호스트 협업 세션과 유휴 만료, 참가자별 상태 및 로컬 변경 표시" },
  "CORE-G29": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: false, verified: false }, sdkCommands: [], hanabokFiles: ["src/components/LazyOfficePanels.tsx","src/components/useEngineLifecycle.ts","src/adapters/office/engineLifecycle.ts","src/adapters/office/validateOfficeOpen.ts","src/components/useOfficeFile.ts","src/components/DocxEditorPanel.tsx","src/components/SpreadsheetPanel.tsx","src/components/PptxEditorPanel.tsx"], notes: "엔진 지연 로딩, 검사 Worker 시간 제한과 해제, 스크롤·자동 저장·세션 성능 측정" },
  "CORE-G30": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: false, verified: false }, sdkCommands: [], hanabokFiles: ["verification/evidence.mjs","verification/failure-reporter.mjs","verification/generate-fixtures.mjs","verification/release-gate.mjs","verification/calculation-comparator.mjs","verification/ooxml-open.spec.mjs","verification/engine-performance.spec.mjs","playwright.ribbon.config.mjs"], notes: "검증 환경과 구조 차이 기록, 실패 기능 연결 및 회귀 기준 검토" },
  "CORE-G21": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: false, write: false, render: false, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/documentSearch.ts","src/components/DocumentSearch.tsx","src/components/FileLibrary.tsx","src/components/HanabokOfficeWorkspace.tsx","desktop/web/main.tsx","demo/adapters/firebaseOfficeAdapter.ts"], notes: "열람 가능한 문서의 복합 검색·정렬·페이지 이동" },
  "CORE-G14": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: true, write: true, render: false, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/saveIntegrity.ts", "demo/adapters/firebaseOfficeAdapter.ts"], notes: "메모리 포트 무결성 및 모의 Firestore 원자적 저장 검증. 운영 호스트 미검증" },
  "CORE-G13": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: false, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/documentProperties.ts", "src/components/DocumentProperties.tsx", "src/components/useOfficeFile.ts"], notes: "파일 정보 기본 속성·텍스트 사용자 지정 속성 편집 및 선택 삭제. 기준 Office 미검증" },
  "CORE-G12": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: false, write: false, render: false, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/markupCompatibility.js", "src/adapters/office/officeSaveGuard.js", "verification/roundtrip-comparator.mjs"], notes: "마크업 진단과 저장 전 확장 정보 손실 차단. 자동 복원과 기준 Office 검증 제외" },
  "CORE-G11": { capability: "adapter", status: "unit-tested", axes: { read: true, edit: false, write: false, render: false, verified: false }, sdkCommands: [], hanabokFiles: ["src/adapters/office/ooxmlPackage.js", "src/adapters/office/validateOfficeOpen.ts"], notes: "웹·데스크톱 기존 문서 열기와 검증 도구의 ZIP·OPC 검사. 기준 Office 미검증" },
  "CORE-G10": { capability: "adapter", status: "roundtrip-tested", axes: { read: true, edit: true, write: true, render: true, verified: false }, sdkCommands: [], hanabokFiles: ["specs/contract.schema.json", "verification/validate-contracts.mjs", "verification/ooxml-inspector.mjs", "verification/release-gate.mjs", "tests/compatibility-verification.test.mjs"], notes: "계약 스키마·capabilities.json·OOXML 무결성·10종 회귀 배포 게이트 자동 검증 완료" },
};

function parseSpec(md) {
  const groupRegex = /^#{3,4}\s+((?:DOCX|XLSX|PPTX|CORE)-G\d+)\.\s+(.+?)\s+\(((?:DOCX|XLSX|PPTX|CORE)-\d{3,4}~\d{3,4})\)\r?\n([\s\S]*?)(?=^#{3,4}\s+(?:DOCX|XLSX|PPTX|CORE)-G\d+\.|^##\s+\d+\.|(?![\s\S]))/gm;
  const groups = [];
  let match;
  while ((match = groupRegex.exec(md)) !== null) {
    const [, groupId, name, idRange, body] = match;
    const product = groupId.split("-")[0];
    const priorityMatch = body.match(/\*\*우선순위:\*\*\s*(P[012])/);
    const refMatch = body.match(/\*\*참조 후보:\*\*\s*(.+)/);
    const hintMatch = body.match(/\*\*(?:구조\/계약 )?조사 (?:후보|키워드):\*\*\s*(.+)/);

    const featureRows = [];
    const rowRegex = /^\|\s*((?:DOCX|XLSX|PPTX|CORE)-\d{3,4})\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|$/gm;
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
if (groups.length !== 300 || groups.some(g => g.featureCount !== 10)) throw new Error("Incomplete v3 catalog");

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
  specVersion: "v3.0",
  specSource: "docs/하나복오피스_3000기능_장기개발설계서_v3.0.md",
  auditedAt: "2026-12-28",
  engines: ENGINE_VERSIONS,
  summary,
  groups,
};

fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
fs.writeFileSync(OUT_PATH, JSON.stringify(payload, null, 2) + "\n", "utf8");
console.log("Generated compatibility/capabilities.json:", JSON.stringify(summary, null, 2));
