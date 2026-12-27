# AGENTS.md — 하나복오피스 (`hanabok-office`) 개발 에이전트 지침

이 문서는 `C:\projects\hanabok-office` 저장소에서 작업하는 모든 AI 에이전트와 개발자가 반드시 준수해야 하는 원칙과 작업 규칙을 정의한다.

## 1. 프로젝트 개요 및 경계

- **제품명 / 패키지명**: 하나복오피스 (`@hanabok/office`, 초기 버전 `v0.1.0`)
- **원본 참조 저장소**: `C:\projects\saenuree3` (**읽기 전용** — 절대 수정·삭제 금지)
- **역할**: 웹 패키지(`@hanabok/office`)와 Windows 데스크톱(`desktop/`)이 공유하는 오피스 문서 편집 엔진(HWP/HWPX, DOCX, XLSX, PPTX, PDF, HTML/Markdown), 리본 명령 계층, 템플릿 바인딩 엔진 제공.
- **제외 범위**: 자체 Django 서버, 자체 로그인 서버, 운영 DB를 구축하지 않는다. 인증·권한·영구 저장·전자결재 상신은 호스트(`saenuree3`)가 담당하며, 본 제품은 `OfficeFilePort` / `OfficeStorageAdapter` / `OfficeWorkspacePort` 인터페이스를 통해 연결된다.

## 2. 핵심 설계 원칙

1. **Document Fidelity First**: HWP/HWPX 및 OOXML(DOCX/XLSX/PPTX) 원본 서식과 레이아웃 보존을 최우선으로 한다.
2. **동적 로딩(Lazy Loading) 및 WASM/Worker 보호**:
   - `@betteroffice/docx-react`, `@betteroffice/xlsx-react`, `@betteroffice/pptx-react`, `@rhwp/editor`, `docx`, `exceljs`, `pptxgenjs`, `pdf-lib`는 해당 문서를 열거나 생성할 때만 동적 로딩한다.
   - Vite 설정의 `optimizeDeps.exclude`에서 `@betteroffice/*` 패키지를 제거하지 않는다(WASM Worker 상대 경로 유지).
3. **엔진 버전 고정 및 라이선스 준수**:
   - BetterOffice 패키지는 `0.6.1`(`@betteroffice/fonts`는 `0.5.0`) 고정 버전을 유지한다(Apache-2.0).
   - `@rhwp/editor`, `@rhwp/core`는 MIT 라이선스를 준수한다.
   - ONLYOFFICE(AGPL v3)는 소스를 결합하지 않고 외부 `api.js` 동적 어댑터(`OnlyOfficePanel`)로만 유지한다.
4. **스타일 격리 및 패키지 경계**:
   - 제품 스타일은 `.hanabok-office-root` 범위로 제한해 호스트 앱의 전역 스타일을 덮어쓰지 않는다.
   - `demo/`의 가상 데이터·역할 전환 코드는 `src/index.ts` 및 npm 배포 산출물(`dist/`)에 포함하지 않는다.
   - React와 React DOM은 `peerDependencies`로 유지한다.
5. **보안 및 배포 제한**:
   - `.env`, 인증정보, 운영 쿠키, 실제 교회 데이터·개인정보, Cloudflare 계정 설정을 저장소에 커밋하지 않는다.
   - 원격 저장소 생성, `git push`, npm 배포, Cloudflare 배포는 사용자의 명시적 승인 전까지 수행하지 않는다.

### UI와 리본 기능 개발

- 기능 개발 전에 `compatibility/ui-mappings.json`에서 기능 ID와 그룹 참조를 찾아 `compatibility/benchmark-references.json`의 비교 항목을 확인한다. 매핑이 없으면 먼저 설계하고 직접 입력·상태·내부 기능에는 리본 버튼을 추가하지 않는다.
- [1,000기능 현행 진단과 공통 UI 규격](docs/하나복오피스_UIUX_벤치마킹_및_1000기능_리본_매핑_통합설계서_v1.0.md)과 [3,000기능 확장 설계](docs/하나복오피스_UIUX_벤치마킹_및_3000기능_리본_매핑_통합설계서_v1.0.md)를 따른다. 새 명령은 표시 문구와 독립적인 commandId로 연결하고, 관련 옵션은 기존 컨트롤에 통합한다.
- 매핑 변경 후 `node verification/generate-ui-mappings.mjs`로 두 부록을 갱신하고 `node verification/generate-ui-mappings.mjs --check`로 일치 여부를 검증한다. 실제 UI 변경은 웹과 Windows 데스크톱에서 선택 상태·키보드·좁은 폭을 확인하고 화면 증거와 미확인 사항을 기록한다.

## 3. 검증 명령

변경 후 아래 명령을 실행해 모두 통과함을 확인한다.

```powershell
npm run typecheck
npm test
npm run build
npm run build:demo
npm run build:desktop
npm pack --dry-run
```

## 4. 주요 문서

- `docs/오피스_이관_대상_목록.md`: `saenuree3` 원본 파일 분류 및 이관 내역
- `docs/오피스_기능_보존_검증표.md`: 기존 기능 대비 1:1 이관 검증 표
- `docs/하나복오피스_개발_지침.md`: 하나복오피스 첫 개발 지침
- `docs/오피스_어댑터와_명령_설계.md`: Office Adapter 및 명령 계층 설계
- `docs/오픈소스_참조와_라이선스.md`: 오픈소스 라이선스 및 채택 기준
- `docs/하나복오피스_1000기능_호환성_명세_v2.0.md`: MS Office 1,000개 호환 기능 Contract-First 명세서 (`compatibility/capabilities.json`, `specs/`, `verification/`와 연동)

## 5. 개발 진행 현황 기록

- 개발 작업을 마치고 검증한 뒤 `version/ver0.1.0.md`부터 해당 버전의 진행 현황을 한글로 갱신한다.
- 날짜별로 완료한 변경, 검증 결과, 미확인 사항과 다음 작업을 구분한다. 기존 기록을 유지하며 최신 날짜를 위에 둔다.
- `docs/`의 새 문서에는 내용을 알아볼 수 있는 한글 파일명을 사용하고 이름을 바꾸면 내부 참조도 갱신한다.
