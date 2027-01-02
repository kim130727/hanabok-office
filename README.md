# 하나복오피스 (`@hanabok/office`)

[기술 문서](docs/README.md) · [XLSX-751~760 완료 검증](docs/하나복오피스_XLSX_751-760_레거시_분포_호환_2_완료_검증.md)

웹과 Windows 데스크톱에서 동일한 편집 엔진을 공유하는 독립형 오피스 패키지 및 데모 프로젝트입니다.
기존 `saenuree3` 통합 플랫폼의 오피스 기능을 보존·분리하여 `v0.1.0`으로 구축했습니다.

[개발 진행 현황](version/ver0.2.0.md) · [마이크로소프트 오피스 호환성 기능 명세](docs/마이크로소프트_오피스_호환성_기능_명세.md)

## 지원 문서 형식 및 엔진

| 형식 | 엔진 / 라이브러리 | 라이선스 | 주요 기능 |
|---|---|---|---|
| **DOCX** | `@betteroffice/docx-react@0.6.1` + `docx` | Apache-2.0 / MIT | Rust+WASM 편집, 리본 명령, 사본/원본 다운로드, ETag 충돌 처리, Content Control 템플릿 생성 |
| **XLSX** | `@betteroffice/xlsx-react@0.6.1` + `exceljs` | Apache-2.0 / MIT | Rust+WASM 스프레드시트 편집, 리본 명령, Named Range / 셀 바인딩 생성 |
| **PPTX** | `@betteroffice/pptx-react@0.6.1` + `@betteroffice/fonts@0.5.0` + `pptxgenjs` | Apache-2.0 / MIT | Rust+WASM 슬라이드 편집, 메트릭 호환 폰트, 플레이스홀더 템플릿 생성 |
| **HWP / HWPX** | `@rhwp/editor@0.9.2` + `@rhwp/core@0.9.2` | MIT | 브라우저 WASM 편집, `hwpctrl` 누름틀 감지·일괄 입력, 20초 자동저장, 서식 보존 검증, PDF/인쇄 |
| **PDF** | `pdf-lib` + 브라우저 PDF 뷰어 | MIT | 페이지 수 검사, Blob URL 안전 열람, 다운로드 |
| **HTML / Markdown / TXT** | 내장 분할 편집기 + `DOMPurify` | Apache-2.0 / MPL-2.0 | 분할/미리보기/소스 전환, 데스크톱·모바일(390px) 미리보기, XSS 정제, 교회 주보/공지 스니펫 |
| **ONLYOFFICE (선택)** | `OnlyOfficePanel` (외부 `api.js` 동적 로드) | AGPL 비결합 | 호스트에 `ONLYOFFICE_SERVER_URL`이 설정된 경우 선택 전환 |

## 디렉터리 구조

```text
src/
  index.ts                   npm 패키지 공개 진입점
  contracts/ports.ts         contracts/v1 공통 인터페이스 사본 (HostContext, OfficeFilePort)
  types/office.ts            오피스·템플릿 공통 타입
  styles/office.css          .hanabok-office-root 범위 격리 스타일
  adapters/office/           OfficeAdapter, CommandAdapter, RibbonCommands, RhwpAdapter, Storage, TemplateBinder, HostHttpAdapter
  components/                Docx/Xlsx/Pptx/Hwp/Pdf/HtmlMarkdown/OnlyOffice 패널, OfficeRibbon, TemplatesWorkspace, HanabokOfficeWorkspace
demo/
  index.html, main.tsx       Cloudflare 정적 데모 앱 (역할 전환 · 충돌 시뮬레이션 · 로컬 파일 열기)
  adapters/                  메모리 전용 데모 어댑터 (새로고침 시 초기화)
desktop/
  HanabokOffice.csproj       Windows WebView2(.NET Framework 4.8) 호스트 초안
  web/                       Windows 오프라인 로컬 파일용 공용 편집기 번들
tests/
  office.test.mjs            명령 어댑터·리본 권한·템플릿 바인딩 단위 테스트
  office-contract.test.mjs   OfficeFilePort·409 CONFLICT·호스트 HTTP 어댑터 계약 테스트
docs/
  오피스_이관_대상_목록.md     이관 대상 목록 및 분류
  오피스_기능_보존_검증표.md          기능 보존 1:1 검증표
```

## 실행 및 빌드 명령

```powershell
# 1. 의존성 설치
npm install

# 2. 정적 데모 개발 서버 실행 (호스트·DB 없이 동작)
npm run dev

# 3. 타입 검사 및 단위 테스트
npm run typecheck
npm test

# 4. npm 패키지 빌드 (dist/)
npm run build

# 5. Cloudflare 정적 데모 빌드 (dist-demo/)
npm run build:demo

# 6. Windows 데스크톱 웹 번들 빌드 (desktop/web-dist/)
npm run build:desktop

# 7. 배포 패키지 파일 목록 확인
npm pack --dry-run
```

## 기존 호스트 어댑터 연동 예시

```tsx
import "@hanabok/office/styles.css";
import {
  HanabokOfficeWorkspace,
  createHostOfficeAdapter,
} from "@hanabok/office";

const api = createHostOfficeAdapter();

export function IntegratedOfficePage() {
  return <HanabokOfficeWorkspace api={api} templatesApi={api} />;
}
```
