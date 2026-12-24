# Cloudflare Pages + Firebase 프리뷰 배포 가이드

이 문서는 `@hanabok/office` UI/편집기를 **Cloudflare Pages(프론트엔드)** + **Firebase(임시 백엔드)** 조합으로 먼저 배포해 화면을 검증·버전업하면서, 이후 `saenuree3` 호스트에 무리 없이 통합하기 위한 설정 방법을 안내합니다.

## 1. 아키텍처 경계 (`saenuree3` 통합 보장)

- Firebase 연동 코드는 `demo/adapters/firebaseOfficeAdapter.ts`에만 격리되어 있으며, npm 패키지 산출물(`dist/`)에는 포함되지 않습니다.
- 편집기 UI(`src/components/HanabokOfficeWorkspace.tsx`)는 `OfficeWorkspacePort` 인터페이스에만 의존하므로, `saenuree3` 통합 시 `createHostOfficeAdapter`로 교체하기만 하면 모든 UI 개선 사항이 그대로 적용됩니다.
- `.env`, Firebase 키, Cloudflare 계정 설정은 절대 저장소에 커밋하지 않고 Cloudflare Pages 환경 변수로만 주입합니다.

## 2. Cloudflare Pages 빌드 설정

Cloudflare Pages 프로젝트 생성 시 아래 값을 입력합니다.

| 항목 | 값 |
| --- | --- |
| **Build command** | `npm run build:demo` |
| **Build output directory** | `dist-demo` |
| **Node.js version** | `20` 이상 |

`demo/public/_headers`와 `demo/public/_redirects`가 `dist-demo/`로 자동 복사되어 WASM MIME 타입, 김정철서체 OTF 캐시, SPA 라우팅이 적용됩니다.

## 3. 환경 변수 설정 (Firebase 연결)

아래 환경 변수를 설정하면 프리뷰 화면이 자동으로 **FIREBASE PREVIEW** 모드로 전환됩니다. 설정하지 않으면 기존 메모리 가상 데모 모드로 동작합니다.

```bash
# 필수: Firebase 프로젝트 ID 및 Storage 버킷
VITE_FIREBASE_PROJECT_ID=your-firebase-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-firebase-project-id.firebasestorage.app

# 선택: Firebase Web API Key (보안 규칙/Auth 사용 시 권장)
VITE_FIREBASE_API_KEY=your-web-api-key

# 선택: Firestore 컬렉션 및 Storage 경로 접두사 (기본값: hanabok_office)
VITE_FIREBASE_COLLECTION_PREFIX=hanabok_office
```

로컬에서 테스트할 때는 루트에 `.env.local` 파일을 만들어 위 값을 넣은 뒤 `npm run dev`로 확인합니다(`.env.*`는 `.gitignore`에 포함되어 커밋되지 않습니다).

## 4. Firebase 콘솔 준비 사항

1. **Firestore Database** 활성화
   - 문서 메타데이터는 `{prefix}_documents` 컬렉션에 저장됩니다.
2. **Firebase Storage** 활성화
   - DOCX/XLSX/PPTX/HWPX/PDF 바이너리는 `{prefix}/documents/{id}.bin` 경로에 저장됩니다.
   - 브라우저에서 직접 업로드/다운로드하므로 Storage 버킷에 CORS 허용이 필요합니다(`gsutil cors set`으로 배포 도메인 허용).
3. **보안 규칙 주의**
   - 프리뷰 단계에서 임시로 열더라도 실제 교회 데이터나 개인정보는 넣지 마세요.
   - 운영 전환 시에는 Firebase 대신 `saenuree3` Django 백엔드(`createHostOfficeAdapter`)로 연결합니다.
