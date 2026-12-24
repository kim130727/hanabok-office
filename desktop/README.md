# 하나복오피스 Windows 데스크톱 준비 가이드 (`desktop/`)

웹 패키지(`@hanabok/office`)와 동일한 편집기 엔진을 Windows 오프라인 환경에서 실행하기 위한 준비 디렉터리다.

## 구성 파일

- `HanabokOffice.csproj`: .NET Framework 4.8 + `Microsoft.Web.WebView2@1.0.3537.50` 기반 WinForms 초안 프로젝트 파일(`saenuree3/desktop/HanabokOffice.csproj`에서 이관).
- `web/index.html`, `web/style.css`, `web/main.tsx`: `OfficeFilePort` + `createStorageFromPort`로 로컬 파일을 열어 공용 편집기에 연결하는 오프라인 웹 번들 진입점.

## 데스크톱 웹 번들 빌드

```powershell
npm run build:desktop
```

출력 폴더는 `desktop/web-dist/`이며, `base: "./"` 상대 경로와 `wasm-unsafe-eval` + `worker-src 'self' blob:` CSP가 적용되어 오프라인 환경에서 WASM/Worker를 로드한다.

## 향후 Windows 설치판 검증 과제 (`HANABOK_OFFICE_HANDOVER.md`)

1. WebView2(.NET) 초안과 Tauri 2 후보 간 동일 DOCX 열기·다른 이름으로 저장·오프라인 재실행 비교.
2. 저장 취소, 외부 파일 변경, 덮어쓰기 충돌, 읽기 전용 파일 테스트.
3. `@rhwp/editor` Studio의 오프라인 로컬 번들링 가능 여부 검증 후 HWP/HWPX 오프라인 지원 확정.
4. Windows 설치 파일/서명은 웹 npm 패키지와 별도로 릴리스 관리.
