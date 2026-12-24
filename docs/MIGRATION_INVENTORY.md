# 하나복오피스 (`hanabok-office`) 이관 대상 목록 (`MIGRATION_INVENTORY.md`)

- **원본 저장소**: `C:\projects\saenuree3` (커밋 `643c5c7`, 읽기 전용 참조)
- **대상 저장소**: `C:\projects\hanabok-office` (초기 버전 `v0.1.0`)
- **작성일**: 2026-12-24
- **공통 규격 원본 해시 (SHA-256)**:
  - `contracts/v1/ports.ts`: `4C9A4EB45C5C1737A15F7E3E5FC0FF3B24E67A5A15A6103EA999D49A459F444B`
  - `contracts/v1/demo.ts`: `833826B41E1C9F467C6BE0BB95A54BE000402CF0CEFC8A8866205E21745EA31A`
  - `contracts/v1/routes.json`: `5D5239A0F114350F98CDA2470F2AE46FD3AF54D43E80171EB321F27BECAC8570`

---

## 1. 이관 분류 기준

| 분류 | 설명 |
|---|---|
| **원본 그대로 복사** | 원본 소스를 변경 없이 그대로 가져와 사용하는 파일 |
| **복사 후 독립 프로젝트에 맞게 수정** | 기존 구현을 최대한 보존하되 호스트(`workspaceApi`, 경로 등) 직접 의존성을 제거하거나 독립 패키지/데모 구조에 맞게 조정한 파일 |
| **공통 컴포넌트로 분리** | `App.tsx` 등에 인라인으로 있던 오피스 UI(멀티 탭 셸, 문서 생성/목록, 스타일)를 독립 패키지·데모·데스크톱 공용 컴포넌트로 추출한 파일 |
| **API Adapter로 대체** | 기존 `workspaceApi` 직접 호출을 `OfficeStorageAdapter` / `OfficeFilePort` / 호스트 HTTP 어댑터 인터페이스로 추상화한 계층 |
| **Mock API로 대체** | 독립 데모·테스트에서 Django 서버와 DB 없이 동작하도록 메모리 저장소·가상 문서·역할 전환 어댑터로 구현한 파일 |
| **Django 호스트에서 유지** | 인증, 권한, DB, 파일 영속화, 전자결재 연결 등 통합 호스트(`saenuree3`)가 계속 담당하는 파일 |
| **참고용 문서** | 기획·아키텍처·오픈소스 검토·ADR 등 참고 문서 |
| **이관 제외** | 보안·개인정보·타 제품(교적·ERP·전자결재)·빌드 산출물·운영 배포 설정 등 복사 금지 대상 |

---

## 2. 프론트엔드 오피스 소스 및 공통 UI

| 원본 경로 (`saenuree3/`) | 대상 경로 (`hanabok-office/`) | 분류 | 상세 사유 및 처리 내용 |
|---|---|---|---|
| `contracts/v1/ports.ts` | `src/contracts/ports.ts` | 원본 그대로 복사 | `HostContext`, `OfficeFilePort` 등 v1 공통 인터페이스 고정 사본 |
| `contracts/v1/demo.ts` | `demo/adapters/demo.ts` | 복사 후 독립 프로젝트에 맞게 수정 | `createOfficeDemo` 유지, 타입 import 경로를 `../../src/contracts/ports`로 조정 |
| `frontend/src/adapters/office/types.ts` | `src/adapters/office/types.ts` | 원본 그대로 복사 | `OfficeCapabilities`, `OfficeAdapter` 공통 편집기 인터페이스 |
| `frontend/src/adapters/office/commandAdapter.ts` | `src/adapters/office/commandAdapter.ts` | 원본 그대로 복사 | `ChurchOfficeCommandAdapter`, `createBetterOfficeCommandAdapter` |
| `frontend/src/adapters/office/ribbonCommands.ts` | `src/adapters/office/ribbonCommands.ts` | 원본 그대로 복사 | DOCX/XLSX/PPTX 리본 명령 정의 및 `viewOnly` 권한 플래그 |
| `frontend/src/adapters/office/rhwpAdapter.ts` | `src/adapters/office/rhwpAdapter.ts` | 원본 그대로 복사 | `@rhwp/editor` 동적 로딩, `hwpctrl` 누름틀 필드 API, 서식 검증, SVG/PDF 내보내기 |
| `frontend/src/adapters/office/storage.ts` | `src/adapters/office/storage.ts` | API Adapter로 대체 | `workspaceApi` 직접 타입 참조 제거 → 독립 `OfficeStorageAdapter` + `OfficeFilePort` 연동 헬퍼(`createStorageFromPort`) 및 `getDownloadUrl` 주입 추가 |
| `frontend/src/adapters/office/templateBinder.ts` | `src/adapters/office/templateBinder.ts` | 복사 후 독립 프로젝트에 맞게 수정 | HWP/DOCX/XLSX/PPTX/HTML/MD 다중 형식 템플릿 바인딩 엔진 보존, 타입 import를 `../../types/office`로 변경 |
| `frontend/src/types/workspace.ts` | `src/types/office.ts` | 복사 후 독립 프로젝트에 맞게 수정 | 오피스·템플릿 관련 타입(`OfficeDocumentItem`, `JsonSchemaProperty`, `TemplateSchemaJson`, `TemplateVersionItem`, `DocumentTemplateItem`, `DocumentSubmissionItem`, `DepartmentMembershipInfo`, `OfficeRevisionItem`) 추출 보존 |
| `frontend/src/components/OfficeRibbon.tsx` | `src/components/OfficeRibbon.tsx` | 복사 후 독립 프로젝트에 맞게 수정 | GenOffice 스타일 리본·명령 검색·상태바(`OfficeStatusBar`) 100% 보존, import 경로 유지 |
| `frontend/src/components/useOfficeFile.ts` | `src/components/useOfficeFile.ts` | 복사 후 독립 프로젝트에 맞게 수정 | 저장/사본 다운로드/원본 다운로드/버전 충돌(409 `CONFLICT`) 처리 로직 보존, 타입 import만 `../types/office`로 정리 |
| `frontend/src/components/DocxEditorPanel.tsx` | `src/components/DocxEditorPanel.tsx` | 복사 후 독립 프로젝트에 맞게 수정 | `@betteroffice/docx-react@0.6.1` + `ko` i18n + 빈 문서 `docx` 생성 + `OfficeRibbon` + ONLYOFFICE 전환 보존 |
| `frontend/src/components/SpreadsheetPanel.tsx` | `src/components/SpreadsheetPanel.tsx` | 복사 후 독립 프로젝트에 맞게 수정 | `@betteroffice/xlsx-react@0.6.1` + `ko` i18n + 빈 문서 `exceljs` 생성 + `OfficeRibbon` 보존 |
| `frontend/src/components/PptxEditorPanel.tsx` | `src/components/PptxEditorPanel.tsx` | 복사 후 독립 프로젝트에 맞게 수정 | `@betteroffice/pptx-react@0.6.1` + `@betteroffice/fonts@0.5.0` + `ko` i18n + 빈 문서 `pptxgenjs` 생성 보존 |
| `frontend/src/components/HwpEditorPanel.tsx` | `src/components/HwpEditorPanel.tsx` | 복사 후 독립 프로젝트에 맞게 수정 | `workspaceApi` 직접 import 및 하드코딩된 `/api/v1/documents/{id}/download/`를 `useOfficeStorage()` 주입 방식으로 전환; 20초 자동저장·누름틀 감지·일괄 입력·서식 검증·PDF 인쇄 100% 보존 |
| `frontend/src/components/PdfPreviewPanel.tsx` | `src/components/PdfPreviewPanel.tsx` | 복사 후 독립 프로젝트에 맞게 수정 | `workspaceApi` 직접 호출 및 다운로드 URL을 `useOfficeStorage()`로 주입; `pdf-lib` 페이지 수 검사 및 Blob iframe 뷰어 보존 |
| `frontend/src/components/HtmlMarkdownEditorPanel.tsx` | `src/components/HtmlMarkdownEditorPanel.tsx` | 복사 후 독립 프로젝트에 맞게 수정 | 분할/미리보기/소스 전환, 데스크톱/모바일(390px) 폭 전환, DOMPurify XSS 정제, 서식/교회 스니펫 삽입 100% 보존 |
| `frontend/src/components/OnlyOfficePanel.tsx` | `src/components/OnlyOfficePanel.tsx` | 복사 후 독립 프로젝트에 맞게 수정 | `workspaceApi.getOnlyOfficeConfig`를 `useOfficeStorage()`로 주입; AGPL 비결합 동적 `api.js` 로딩 보존 |
| `frontend/src/components/TemplatesWorkspace.tsx` | `src/components/TemplatesWorkspace.tsx` | 복사 후 독립 프로젝트에 맞게 수정 | Template Builder + 동적 JSON Schema 입력폼 + 바인딩 미리보기 + 제출 목록 보존; `workspaceApi`를 `OfficeTemplatesPort` 주입 방식으로 분리하고 결재 상신 콜백 위임 |
| `frontend/src/App.tsx` (오피스 영역) | `src/components/HanabokOfficeWorkspace.tsx` | 공통 컴포넌트로 분리 | 멀티 탭 편집기 전환, 지연 로딩(`React.lazy`), 새 문서 생성 모달, 로컬 파일 열기/업로드, 이름 변경, 삭제, 문서 목록/검색/필터 UI 추출 |
| `frontend/src/api/client.ts` (오피스 엔드포인트) | `src/adapters/office/hostHttpAdapter.ts` | API Adapter로 대체 | 실제 `saenuree3` Django 호스트(`/api/v1/documents/...`, CSRF/쿠키, `X-Expected-ETag`, `X-Save-Note`, 409 충돌) 연결용 어댑터 구현 |
| (신규 독립 데모) | `demo/adapters/mockOfficeWorkspace.ts` | Mock API로 대체 | 가상 문서(DOCX/XLSX/PPTX/HWPX/PDF/HTML/MD), 로컬 파일 열기, 버전 충돌 시뮬레이션, 역할 전환(편집자/열람자/관리자) 메모리 어댑터 |
| `frontend/src/index.css` | `src/styles/office.css` | 공통 컴포넌트로 분리 | 새누리3교회/하나복 디자인 토큰(`--color-forest`, `--color-paper`, `--color-marigold`, `indigo`/`slate` 팔레트)을 `.hanabok-office-root` 범위로 격리하여 호스트 전역 스타일 오염 방지 |

---

## 3. WASM, Worker, 폰트, 동적 로딩 및 설정 파일

| 원본 경로 / 패키지 | 대상 경로 / 설정 | 분류 | 상세 사유 및 처리 내용 |
|---|---|---|---|
| `frontend/vite.config.ts` (`optimizeDeps.exclude`) | `vite.config.ts`, `vite.demo.config.ts`, `vite.desktop.config.ts` | 복사 후 독립 프로젝트에 맞게 수정 | `@betteroffice/docx`, `@betteroffice/xlsx`, `@betteroffice/pptx` 및 각 `-react` 패키지를 `optimizeDeps.exclude`에 유지하여 WASM/Worker 상대 경로 깨짐 방지 |
| `frontend/vite.office.ts` | `vite.desktop.config.ts` | 복사 후 독립 프로젝트에 맞게 수정 | 데스크톱용 WebView2 정적 번들 빌드 설정(`desktop/web-dist` 출력, 라이선스 파일 포함)으로 발전 |
| `frontend/office/index.html` | `desktop/web/index.html` | 복사 후 독립 프로젝트에 맞게 수정 | `wasm-unsafe-eval`, `worker-src 'self' blob:` CSP 유지, 데스크톱 진입점 연결 |
| `frontend/office/style.css` | `desktop/web/style.css` | 복사 후 독립 프로젝트에 맞게 수정 | 데스크톱 웹 셸 스타일 보존 및 경로 업데이트 |
| `desktop/HanabokOffice.csproj` | `desktop/HanabokOffice.csproj` | 복사 후 독립 프로젝트에 맞게 수정 | .NET Framework 4.8 + `Microsoft.Web.WebView2@1.0.3537.50` WinForms 초안 유지 (`desktop/obj/` 빌드 산출물은 제외) |
| `@betteroffice/*` (`0.6.1`), `@betteroffice/fonts` (`0.5.0`) | `package.json` (`dependencies`) | 원본 그대로 복사 | 공식 고정 버전 유지, Rust+WASM + Web Worker + 내장 폰트 동적 로딩 |
| `@rhwp/editor` (`^0.9.2`), `@rhwp/core` (`^0.9.2`) | `package.json` (`dependencies`) | 원본 그대로 복사 | HWP/HWPX 브라우저 WASM 편집기 동적 `import("@rhwp/editor")` |
| `docx`, `exceljs`, `pptxgenjs`, `pdf-lib`, `dompurify`, `lucide-react` | `package.json` (`dependencies`) | 원본 그대로 복사 | 빈 문서 생성·템플릿 바인딩·PDF 검사·XSS 정제·아이콘 의존성 유지 |
| `frontend/tests/office.test.mjs` | `tests/office.test.mjs` | 복사 후 독립 프로젝트에 맞게 수정 | 명령 어댑터/리본 권한 테스트 이관 + `templateBinder` / `OfficeFilePort` / 충돌 시나리오 테스트 확장 |
| `frontend/tests/hanabok.test.mjs` (Office 부분) | `tests/office-contract.test.mjs` | 복사 후 독립 프로젝트에 맞게 수정 | `createOfficeDemo` 바이트 격리 및 stale ETag `CONFLICT` 계약 테스트 이관 |
| `frontend/tsconfig.json`, `frontend/src/vite-env.d.ts` | `tsconfig.json`, `tsconfig.build.json`, `src/vite-env.d.ts` | 복사 후 독립 프로젝트에 맞게 수정 | 엄격 TS 검사 + npm 라이브러리 `.d.ts` 생성 설정 분리 |

---

## 4. Django 호스트 유지 대상 (API·업무 규칙 분석 참고)

| 원본 경로 (`saenuree3/`) | 분류 | 분석 결과 요약 |
|---|---|---|
| `backend/workspace/api_views.py` | Django 호스트에서 유지 | `/api/v1/documents/`, `/upload/`, `/{id}/content/` (`ETag`, `X-Document-Version`, `X-Expected-ETag`, `X-Save-Note`, 409 `CONFLICT`), `/{id}/download/`, 최대 50MB 제한 |
| `backend/workspace/services.py` | Django 호스트에서 유지 | 문서 생성/버전 증가/리비전 스냅샷/충돌 검사(`StorageConflictError`) 규칙 |
| `backend/workspace/permissions.py` | Django 호스트에서 유지 | `can_view_office_document`, `can_edit_office_document` 서버 권한 판단 |
| `backend/workspace/template_engine.py`, `template_views.py` | Django 호스트에서 유지 | JSON Schema 템플릿 저장, 정규화 컬럼(`event_date`, `amount_krw`, `participant_count`) 추출 및 결재 연동 |
| `backend/workspace/onlyoffice_views.py` | Django 호스트에서 유지 | `ONLYOFFICE_SERVER_URL` 설정 시 외부 DocumentServer 콜백/JWT 발급 |
| `backend/workspace/storage/*` | Django 호스트에서 유지 | `LocalStorageAdapter`, `DatabaseStorageAdapter`, `GoogleDriveAdapter`, `B2StorageAdapter` |
| `backend/workspace/approval_bridge.py` | Django 호스트에서 유지 | 문서/제출물 → `approvals.Document` 스냅샷 상신 브리지 |

---

## 5. 참고용 문서 (`docs/`)

기존 `saenuree3/docs/`에서 이미 `docs/`로 배치된 기획·아키텍처·오픈소스 문서는 참고용으로 유지한다.
- 핵심 참고 문서: `HANABOK_PLAN.md`, `HANABOK_ARCHITECTURE.md`, `HANABOK_API_CONTRACTS.md`, `HANABOK_VERSION_POLICY.md`, `HANABOK_OFFICE_HANDOVER.md`, `OFFICE_ADAPTER.md`, `OPEN_SOURCE_REFERENCES.md`, `DECISIONS.md`, `TEMPLATE_SYSTEM.md`, `STORAGE_ADAPTER.md`, `genoffice_betteroffice_기능비교 명세.md`, `UI_UX_GUIDELINES.md`.

---

## 6. 이관 제외 대상 (보안 및 경계 준수)

| 원본 경로 / 항목 | 분류 | 제외 사유 |
|---|---|---|
| `.git/`, `backups/`, `*.log` | 이관 제외 | 기존 Git 이력·백업·로그는 분리(독립 저장소 신규 초기화) |
| `.env`, `backend/.env`, OAuth/API 키 | 이관 제외 | 인증정보 및 운영 비밀값 복사 금지 |
| `node_modules/`, `backend/.venv/`, `desktop/obj/` | 이관 제외 | 의존성 및 기존 빌드 캐시 산출물 제외 |
| `backend/db.sqlite3`, 운영 DB/개인정보, 사용자 업로드 파일 | 이관 제외 | 실제 데이터 및 개인정보 복사 금지 |
| `wrangler.jsonc`, `frontend/wrangler.jsonc`, `.wrangler/`, `frontend/worker/django.mjs` | 이관 제외 | 호스트 Cloudflare 계정·운영 Worker 프록시 설정 복사 금지 |
| `frontend/src/features/erp/*`, `frontend/src/features/members/*`, `frontend/src/eapproval/*` | 이관 제외 | 타 제품(`hanabok-erp`, `hanabok-members`) 범위 |
| `frontend/src/components/BulletinCmsWorkspace.tsx`, `ChurchDataWorkspace.tsx`, `MeetingWorkspace.tsx`, `PublicChurchHome.tsx`, `WorshipStudioWorkspace.tsx`, `LoginView.tsx`, `ApprovalSubmitModal.tsx`, `frontend/src/devstudio/*` | 이관 제외 | 호스트 전용 워크스페이스/인증/결재 모달 기능 |
| `frontend/public/saenuree3.jpg`, `frontend/public/bulletin.png`, `logo/*` | 이관 제외 | 특정 교회(새누리3교회) 운영 자산은 호스트에 유지 |
