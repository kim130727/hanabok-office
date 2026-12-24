# 하나복오피스 (`hanabok-office`) 기능 보존 검증표 (`FEATURE_PARITY.md`)

- **비교 기준**: `C:\projects\saenuree3@643c5c7` → `C:\projects\hanabok-office` (`v0.1.0`)
- **검증일**: 2026-12-24
- **검증 상태 범례**:
  - `정상 이관`: 기존 구현과 UI·명령·동작이 1:1로 이관되고 빌드/테스트까지 확인됨
  - `부분 이관`: 핵심 엔진·UI는 이관되었으나 일부 환경(오프라인 번들·설치판 등) 후속 작업 남음
  - `호스트 연동 필요`: 인증·영구 저장·전자결재 상신·ONLYOFFICE 서버 등 `saenuree3` 호스트 어댑터 연결 시 활성화
  - `미구현`: 향후 로드맵 범위
  - `추가 검증 필요`: 실 브라우저/Windows 오프라인 환경에서 실제 교회 양식 파일로 추가 검증 필요

---

## 1. 문서 형식별 편집기 기능 비교

| 기능 영역 | `saenuree3` 원본 구현 | `hanabok-office` 이관 위치 | 상태 | 비고 |
|---|---|---|---|---|
| **DOCX 편집기** | `DocxEditorPanel.tsx` (`@betteroffice/docx-react@0.6.1`, `ko` i18n, `docx` 빈 문서 생성) | `src/components/DocxEditorPanel.tsx` | 정상 이관 | `OfficeStorage` 주입으로 분리, 지연 로딩 유지 |
| **XLSX 편집기** | `SpreadsheetPanel.tsx` (`@betteroffice/xlsx-react@0.6.1`, `ko` i18n, `exceljs` 빈 문서 생성) | `src/components/SpreadsheetPanel.tsx` | 정상 이관 | `OfficeStorage` 주입, 지연 로딩 유지 |
| **PPTX 편집기** | `PptxEditorPanel.tsx` (`@betteroffice/pptx-react@0.6.1`, `@betteroffice/fonts@0.5.0`, `pptxgenjs` 빈 문서 생성) | `src/components/PptxEditorPanel.tsx` | 정상 이관 | 메트릭 호환 폰트(`Arial`) 포함, 지연 로딩 유지 |
| **HWP / HWPX 편집기** | `HwpEditorPanel.tsx`, `rhwpAdapter.ts` (`@rhwp/editor@0.9.2`, `hwpctrl`, 20초 자동저장, 서식 검증, PDF 인쇄) | `src/components/HwpEditorPanel.tsx`, `src/adapters/office/rhwpAdapter.ts` | 정상 이관 | 하드코딩된 `workspaceApi`와 `/api/v1/documents/{id}/download/`를 `useOfficeStorage()`로 전환, 사본 다운로드 추가 |
| **PDF 미리보기 & 검사** | `PdfPreviewPanel.tsx` (`pdf-lib` 페이지 수 검사, iframe Blob 뷰어, 다운로드) | `src/components/PdfPreviewPanel.tsx` | 정상 이관 | `useOfficeStorage()` 주입 + Blob 폴백 다운로드 지원 |
| **HTML / Markdown / TXT 편집기** | `HtmlMarkdownEditorPanel.tsx` (분할/미리보기/소스, 데스크톱·모바일 390px, DOMPurify XSS 정제, 교회 주보/소식 스니펫) | `src/components/HtmlMarkdownEditorPanel.tsx` | 정상 이관 | 원본 기능 100% 보존 |
| **ONLYOFFICE 외부 어댑터** | `OnlyOfficePanel.tsx` (AGPL 비결합, 외부 `api.js` 동적 로드) | `src/components/OnlyOfficePanel.tsx` | 호스트 연동 필요 | `useOfficeStorage().getOnlyOfficeConfig()` 주입 방식으로 이관; 호스트 `ONLYOFFICE_SERVER_URL` 설정 시 활성화 |

---

## 2. 리본 메뉴, 명령 계층, 파일·충돌 처리 비교

| 기능 영역 | `saenuree3` 원본 구현 | `hanabok-office` 이관 위치 | 상태 | 비고 |
|---|---|---|---|---|
| **공통 리본 메뉴 & 명령 검색** | `OfficeRibbon.tsx`, `OfficeStatusBar` (홈/서식/삽입/검토/보기/파일·결재 탭, 명령 검색, 읽기 전용 버튼 제한) | `src/components/OfficeRibbon.tsx` | 정상 이관 | 100% 보존 |
| **공통 명령 어댑터** | `commandAdapter.ts`, `ribbonCommands.ts` (`execute`, `canExecute`, `getCommandState`, `subscribe`, `undo`, `redo`) | `src/adapters/office/commandAdapter.ts`, `src/adapters/office/ribbonCommands.ts` | 정상 이관 | 단위 테스트 3종 이관 및 통과 |
| **파일 저장·사본/원본 다운로드** | `useOfficeFile.ts` (`save`, `copy`, `original`, 자체 저장 시 에디터 리마운트 방지) | `src/components/useOfficeFile.ts` | 정상 이관 | 100% 보존 |
| **ETag 기반 버전 충돌 (409)** | `api_views.py` `X-Expected-ETag` → 409 `CONFLICT` | `src/adapters/office/hostHttpAdapter.ts`, `demo/adapters/mockOfficeWorkspace.ts`, `demo/adapters/demo.ts` | 정상 이관 | `OfficeHttpError(409, "CONFLICT")` 및 데모 충돌 시뮬레이션 버튼 제공, 단위 테스트 통과 |
| **HWP 자동저장 (20초 dirty 감지)** | `HwpEditorPanel.tsx` (`getDocumentState().dirty` → 자동 저장 후 `notifyHostSaved`) | `src/components/HwpEditorPanel.tsx` | 정상 이관 | 토글 체크박스 포함 100% 보존 |
| **멀티 탭 셸·생성·열기·이름변경·삭제** | `App.tsx` 오피스 섹션 (멀티 탭, 새 문서 모달, 파일 업로드, 이름 변경, 삭제, 즐겨찾기) | `src/components/HanabokOfficeWorkspace.tsx` | 정상 이관 | 호스트·데모 공용 컴포넌트로 분리 |
| **템플릿 빌더 & 데이터 바인딩** | `TemplatesWorkspace.tsx`, `templateBinder.ts` (HWP 누름틀, DOCX Content Control, XLSX Named Range/셀, PPTX 플레이스홀더, HTML/MD 슬롯) | `src/components/TemplatesWorkspace.tsx`, `src/adapters/office/templateBinder.ts` | 정상 이관 | `OfficeTemplatesPort` 주입으로 분리, 데모에서 DOCX/XLSX 템플릿 합성·편집 확인 가능 |

---

## 3. 호스트 연동 및 데스크톱·배포 경계 비교

| 항목 | `saenuree3` 원본 구현 | `hanabok-office` 이관 위치 | 상태 | 비고 |
|---|---|---|---|---|
| **contracts/v1 공통 인터페이스** | `contracts/v1/ports.ts` (`HostContext`, `OfficeFilePort`) | `src/contracts/ports.ts`, `src/adapters/office/storage.ts` (`createStorageFromPort`) | 정상 이관 | SHA-256 해시 기록 및 계약 테스트 통과 |
| **호스트 HTTP 어댑터** | `frontend/src/api/client.ts` (쿠키/CSRF, `/api/v1/documents/...`) | `src/adapters/office/hostHttpAdapter.ts` (`createHostOfficeAdapter`, `createHostOfficeFilePort`) | 호스트 연동 필요 | 실제 `saenuree3` Django 세션 환경 통합 시험 시 검증 예정 |
| **전자결재 상신 모달 연결** | `ApprovalSubmitModal.tsx` | `HanabokOfficeWorkspace` (`onSubmitApproval`, `onSubmitTemplateApproval` 콜백) | 호스트 연동 필요 | 결재 UI는 `saenuree3` / `hanabok-erp` 범위; 콜백으로 위임 |
| **Windows 데스크톱 웹 번들** | `frontend/office/`, `frontend/vite.office.ts` | `desktop/web/index.html`, `style.css`, `main.tsx`, `vite.desktop.config.ts` | 정상 이관 | `npm run build:desktop` → `desktop/web-dist/` 빌드 통과 |
| **Windows 설치판 (WebView2 / Tauri 2)** | `desktop/HanabokOffice.csproj` (초안) | `desktop/HanabokOffice.csproj`, `desktop/README.md` | 부분 이관 | WinForms WebView2 진입점(`Program.cs`) 및 Tauri 2 비교·오프라인 HWP Studio 검증은 후속 과제 |
| **실제 교회 양식 Fidelity 검증** | — | — | 추가 검증 필요 | 실제 HWP/HWPX/DOCX/XLSX/PPTX 양식 복사본으로 표·그림·쪽 배치 비교 필요 |

---

## 4. 자동화 검증 실행 결과 (`v0.1.0`)

| 검증 명령 | 결과 | 확인 내용 |
|---|---|---|
| `npm run typecheck` | 통과 | `src/`, `demo/`, `desktop/web/` 전체 TypeScript 엄격 검사 오류 0건 |
| `npm test` | 통과 (6/6) | `commandAdapter`, `ribbonCommands` 읽기전용 권한, `templateBinder`, `createOfficeDemo`, `hostHttpAdapter` 409 CONFLICT 검증 |
| `npm run build` | 통과 | `dist/index.js` (141.8 kB), `dist/office.css` (0.54 kB), `.d.ts` 타입 선언 생성 |
| `npm run build:demo` | 통과 | `dist-demo/` 정적 데모 빌드 완료 (WASM/Worker/폰트 포함, 실제 API·비밀값 없음) |
| `npm run build:desktop` | 통과 | `desktop/web-dist/` 오프라인 상대 경로(`base: "./"`) 빌드 완료 |
| `npm pack --dry-run` | 통과 | 총 26개 파일(41.7 kB), `demo/`·`desktop/`·`tests/`·가상 데이터 제외 확인 |
