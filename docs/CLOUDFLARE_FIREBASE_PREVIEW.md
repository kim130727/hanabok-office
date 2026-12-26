# Cloudflare Pages + Firebase Spark(무료 요금제) 프리뷰 배포 가이드

이 문서는 `@hanabok/office` UI/편집기를 **Cloudflare Pages(프론트엔드)** + **Firebase Spark 무료 요금제(Firestore + Authentication)** 조합으로 운영·검증하고, 이후 `saenuree3` 호스트에 무리 없이 통합하기 위한 설정 방법을 안내합니다.

> **Blaze 요금제 불필요**: Firebase Storage 의존성을 완전히 제거했으며, 모든 문서 본문은 JSON으로 직렬화해 Firestore에 1 MiB 미만 청크로 분할 저장합니다.

## 1. 아키텍처 경계 (`saenuree3` 통합 보장)

- Firebase 연동 코드는 `demo/adapters/`(`firebaseOfficeAdapter.ts`, `firebaseAuth.ts`, `indexedDbDraftStore.ts`)에만 격리되어 있으며, npm 패키지 산출물(`dist/`)에는 포함되지 않습니다.
- 편집기 UI(`src/components/HanabokOfficeWorkspace.tsx`)는 `OfficeWorkspacePort` 인터페이스에만 의존하므로, `saenuree3` 통합 시 `createHostOfficeAdapter`로 교체하기만 하면 모든 UI 개선 사항이 그대로 적용됩니다.
- `.env`, Firebase 키, Cloudflare 계정 설정은 절대 저장소에 커밋하지 않고 Cloudflare Pages 환경 변수로만 주입합니다.

## 2. 데이터 저장 구조 (Firestore JSON 분할 + IndexedDB 임시 저장)

1. **문서 메타데이터**: `{prefix}_documents/{docId}`
   - `title`, `doc_type`, `visibility`, `owner_uid`, `version`, `remote_etag`, `chunk_count`, `payload_encoding`, `payload_bytes`, `storage_mode: "firestore_json_chunks"`
2. **문서 본문 JSON 청크**: `{prefix}_documents/{docId}/chunks/{index}`
   - 텍스트(HTML/MD/TXT)는 `encoding: "utf8"`, 바이너리(DOCX/XLSX/PPTX/HWP/HWPX/PDF)는 `encoding: "base64"`로 감싼 JSON(`FirestoreDocumentBodyJson`)을 생성합니다.
   - Firestore 단일 문서 1 MiB(1,048,576 B) 제한을 초과하지 않도록 UTF-8 바이트 기준 **700,000 B** 단위로 분할 저장합니다.
3. **IndexedDB 임시 저장**:
   - 문서 생성·수정·업로드 시 Firestore 전송 전에 브라우저 IndexedDB(`hanabok_office_drafts_{projectId}`)에 먼저 임시 저장(`synced: false`)하고, Firestore 저장이 완료되면 동기화 완료(`synced: true`)로 표시합니다.
   - 네트워크 장애·충돌로 저장이 실패해도 상단 **임시 저장** 메뉴에서 미동기화 초안을 확인하고 재동기화할 수 있습니다.

## 3. Cloudflare Pages 빌드 설정

| 항목 | 값 |
| --- | --- |
| **Build command** | `npm run build:demo` |
| **Build output directory** | `dist-demo` |
| **Node.js version** | `20` 이상 |

`demo/public/_headers`가 `dist-demo/`로 자동 복사되어 WASM MIME 타입과 김정철서체 OTF 캐시가 적용됩니다.

## 4. 환경 변수 설정 (Firebase Spark 연결)

아래 환경 변수를 설정하면 프리뷰 화면이 자동으로 **FIREBASE SPARK** 모드로 전환됩니다. 설정하지 않으면 기존 메모리 가상 데모 모드로 동작합니다.

```bash
# 필수: Firebase 프로젝트 ID (Firebase Storage 버킷은 필요하지 않음)
VITE_FIREBASE_PROJECT_ID=your-firebase-project-id

# 권장: Firebase Web API Key (Firebase Authentication 로그인 및 보안 규칙 적용 시 필수)
VITE_FIREBASE_API_KEY=your-web-api-key

# 선택: Firestore 컬렉션 접두사 (기본값: hanabok_office)
VITE_FIREBASE_COLLECTION_PREFIX=hanabok_office
```

로컬에서 테스트할 때는 루트에 `.env.local` 파일을 만들어 위 값을 넣은 뒤 `npm run dev`로 확인합니다(`.env.*`는 `.gitignore`에 포함되어 커밋되지 않습니다).

## 5. Firebase 콘솔 준비 사항 (Spark 무료 요금제)

1. **Firestore Database** 활성화 (프로덕션 모드 권장)
2. **Firebase Authentication** 활성화
   - **이메일/비밀번호** 로그인 활성화
   - (선택) 빠른 프리뷰 체험을 원하면 **익명(Anonymous)** 로그인도 활성화
3. **Firestore 보안 규칙 배포**
   - 저장소 루트의 [`firestore.rules`](../firestore.rules) 내용을 Firebase 콘솔 → Firestore Database → 규칙(Rules)에 붙여넣어 게시합니다.
   - 규칙은 모든 읽기/쓰기에 `request.auth != null`을 요구하며, 개인 문서(`PRIVATE`) 및 문서 수정·삭제는 `owner_uid == request.auth.uid`인 소유자만 허용합니다.
   - 청크 문서 크기는 900,000 B 이하로 검증해 1 MiB 제한 위반을 사전에 차단합니다.
4. **주의 사항**
   - 프리뷰 단계에서 실제 교회 데이터나 개인정보는 넣지 마세요.
   - 운영 전환 시에는 Firebase 대신 `saenuree3` Django 백엔드(`createHostOfficeAdapter`)로 연결합니다.
