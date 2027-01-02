# 하나복오피스 호환성 현황 리포트 (자동 생성)

- **기준 명세**: `docs/하나복오피스_3000기능_장기개발설계서_v3.0.md` (v3.0)
- **실사 기준일**: 2026-12-28
- **총 분류 / 기능 수**: 300개 분류 / 3000개 기능
- **상세 계약(Contract) 작성 수**: 1428건
- **기능 구현률 (참고 지표)**: 73.2% (2195 / 3000)
- **기준 Office 검증률**: 0% (0 / 3000, 미시험 3000 · 미지원 30 · 보존 전용 65)

## 1. 제품별 · 우선순위별 규모

| 제품 | 기능 수 | 기반 엔진 |
|---|---:|---|
| DOCX | 700 | `@betteroffice/docx-react@0.6.1 + docx@9.x` |
| XLSX | 1300 | `@betteroffice/xlsx-react@0.6.1 + exceljs@4.x` |
| PPTX | 700 | `@betteroffice/pptx-react@0.6.1 + pptxgenjs@4.x + pdf-lib@1.x` |
| CORE | 300 | `@hanabok/office@0.1.0` |

## 2. 엔진 능력(Capability) 분포

| Capability | 기능 수 | 비율 |
|---|---:|---:|
| `adapter` | 1445 | 48.2% |
| `native` | 760 | 25.3% |
| `unknown` | 700 | 23.3% |
| `preserve-only` | 45 | 1.5% |
| `unsupported` | 30 | 1.0% |
| `extend-engine` | 20 | 0.7% |

## 3. 완료 단계(Status) 분포

| Status | 기능 수 | 비율 |
|---|---:|---:|
| `roundtrip-tested` | 1555 | 51.8% |
| `proposed` | 700 | 23.3% |
| `unit-tested` | 640 | 21.3% |
| `preserve-only` | 65 | 2.2% |
| `unsupported` | 30 | 1.0% |
| `specified` | 10 | 0.3% |

## 4. 상세 계약(Contract) 목록

| ID | 기능명 | 우선순위 | Capability | Status | Verified |
|---|---|---|---|---|---|
| `CORE-001` | OPC 패키지 검증 | P0 | `adapter` | `unit-tested` | No |
| `CORE-021` | 저장 단축키 | P0 | `adapter` | `implemented` | No |
| `CORE-041` | dirty 표시 | P0 | `adapter` | `unit-tested` | No |
| `CORE-054` | 버전 비교 | P1 | `adapter` | `unit-tested` | No |
| `CORE-061` | 읽기 전용 | P0 | `adapter` | `unit-tested` | No |
| `CORE-066` | XML 안전 파싱 | P0 | `adapter` | `unit-tested` | No |
| `CORE-067` | ZIP 안전 처리 | P0 | `adapter` | `unit-tested` | No |
| `CORE-069` | 매크로 및 OLE 차단 | P0 | `adapter` | `unit-tested` | No |
| `CORE-071` | 실시간 공동편집 및 CRDT 동기화 (Yjs / Yrs P2 설계) | P2 | `extend-engine` | `specified` | No |
| `CORE-081` | 김정철서체 한국어 폰트 폴백 및 스타일 격리 환경 | P1 | `adapter` | `unit-tested` | No |
| `CORE-094` | Office 재열기 | P0 | `adapter` | `specified` | No |
| `CORE-098` | 성능 벤치마크 | P0 | `adapter` | `unit-tested` | No |
| `CORE-100` | 회귀 배포 게이트 | P0 | `adapter` | `unit-tested` | No |
| `CORE-101` | 중복 ZIP 엔트리 거부 | P0 | `adapter` | `unit-tested` | No |
| `CORE-102` | CRC 오류 탐지 | P0 | `adapter` | `unit-tested` | No |
| `CORE-103` | ZIP 엔트리 개수 제한 | P0 | `adapter` | `unit-tested` | No |
| `CORE-104` | 총 압축해제 크기 제한 | P0 | `adapter` | `unit-tested` | No |
| `CORE-105` | 압축 비율 제한 | P0 | `adapter` | `unit-tested` | No |
| `CORE-106` | 파일명 경로 정규화 | P0 | `adapter` | `unit-tested` | No |
| `CORE-107` | 절대 경로 엔트리 차단 | P0 | `adapter` | `unit-tested` | No |
| `CORE-108` | 관계 상대 경로 해석 | P0 | `adapter` | `unit-tested` | No |
| `CORE-109` | 관계 ID 중복 검사 | P0 | `adapter` | `unit-tested` | No |
| `CORE-110` | 필수 콘텐츠 타입 검사 | P0 | `adapter` | `unit-tested` | No |
| `CORE-111` | mc:Ignorable 보존 | P0 | `adapter` | `unit-tested` | No |
| `CORE-112` | mc:AlternateContent 선택 | P0 | `adapter` | `unit-tested` | No |
| `CORE-113` | mc:Fallback 읽기 | P0 | `adapter` | `unit-tested` | No |
| `CORE-114` | 미지원 속성 보존 | P0 | `adapter` | `unit-tested` | No |
| `CORE-115` | 미지원 파트 관계 보존 | P0 | `adapter` | `unit-tested` | No |
| `CORE-116` | 사용하지 않는 파트 정리 정책 | P0 | `adapter` | `unit-tested` | No |
| `CORE-117` | Strict 네임스페이스 해석 | P0 | `adapter` | `unit-tested` | No |
| `CORE-118` | Transitional 네임스페이스 해석 | P0 | `adapter` | `unit-tested` | No |
| `CORE-119` | 혼합 규격 경고 | P0 | `adapter` | `unit-tested` | No |
| `CORE-120` | 확장 URI 충돌 검사 | P0 | `adapter` | `unit-tested` | No |
| `CORE-121` | 제목 메타데이터 | P0 | `adapter` | `roundtrip-tested` | No |
| `CORE-122` | 제목 외 주제 메타데이터 | P0 | `adapter` | `roundtrip-tested` | No |
| `CORE-123` | 작성자 메타데이터 | P0 | `adapter` | `roundtrip-tested` | No |
| `CORE-124` | 마지막 수정자 | P0 | `adapter` | `roundtrip-tested` | No |
| `CORE-125` | 생성 시각 | P0 | `adapter` | `roundtrip-tested` | No |
| `CORE-126` | 수정 시각 | P0 | `adapter` | `roundtrip-tested` | No |
| `CORE-127` | 문서 설명 | P0 | `adapter` | `roundtrip-tested` | No |
| `CORE-128` | 키워드 | P0 | `adapter` | `roundtrip-tested` | No |
| `CORE-129` | 사용자 사용자정의 속성 | P0 | `adapter` | `roundtrip-tested` | No |
| `CORE-130` | 메타데이터 삭제 선택 | P0 | `adapter` | `roundtrip-tested` | No |
| `CORE-131` | 저장 전 파일 해시 | P0 | `adapter` | `unit-tested` | No |
| `CORE-132` | 저장 후 파일 해시 | P0 | `adapter` | `unit-tested` | No |
| `CORE-133` | 청크 순서 검증 | P0 | `adapter` | `unit-tested` | No |
| `CORE-134` | 청크 해시 검증 | P0 | `adapter` | `unit-tested` | No |
| `CORE-135` | 청크 누락 탐지 | P0 | `adapter` | `unit-tested` | No |
| `CORE-136` | 중간 저장 실패 롤백 | P0 | `adapter` | `unit-tested` | No |
| `CORE-137` | 신규 버전 commit marker | P0 | `adapter` | `unit-tested` | No |
| `CORE-138` | 부분 업로드 정리 | P0 | `adapter` | `unit-tested` | No |
| `CORE-139` | 중복 요청 idempotency | P0 | `adapter` | `unit-tested` | No |
| `CORE-140` | 최신 버전 확인 | P0 | `adapter` | `unit-tested` | No |
| `CORE-141` | 초안 저장 크기 제한 | P0 | `adapter` | `unit-tested` | No |
| `CORE-142` | 저장소 쿼터 경고 | P0 | `adapter` | `unit-tested` | No |
| `CORE-143` | 오프라인 자동저장 간격 | P0 | `adapter` | `unit-tested` | No |
| `CORE-144` | 초안 문서 ID 연계 | P0 | `adapter` | `unit-tested` | No |
| `CORE-145` | 미동기화 초안 목록 | P0 | `adapter` | `unit-tested` | No |
| `CORE-146` | 복구본 버전 식별 | P0 | `adapter` | `unit-tested` | No |
| `CORE-147` | 초안 복구 후 즉시 저장 | P0 | `adapter` | `unit-tested` | No |
| `CORE-148` | 초안 무시 확인 | P0 | `adapter` | `unit-tested` | No |
| `CORE-149` | 초안 오래된 버전 정책 | P0 | `adapter` | `unit-tested` | No |
| `CORE-150` | 초안 수동 다운로드 | P0 | `adapter` | `unit-tested` | No |
| `CORE-151` | 다른 탭 ETag 변경 | P0 | `adapter` | `unit-tested` | No |
| `CORE-152` | 다른 사용자 ETag 변경 | P0 | `adapter` | `unit-tested` | No |
| `CORE-153` | 읽기 직후 수정 충돌 | P0 | `adapter` | `unit-tested` | No |
| `CORE-154` | 저장 직전 삭제 충돌 | P0 | `adapter` | `unit-tested` | No |
| `CORE-155` | 이름 변경 중 저장 | P0 | `adapter` | `unit-tested` | No |
| `CORE-156` | 충돌 내 버전 미리보기 | P0 | `adapter` | `unit-tested` | No |
| `CORE-157` | 충돌 상대 버전 미리보기 | P0 | `adapter` | `unit-tested` | No |
| `CORE-158` | 충돌 사본 새 ID | P0 | `adapter` | `unit-tested` | No |
| `CORE-159` | 충돌 후 재시도 전 재조회 | P0 | `adapter` | `unit-tested` | No |
| `CORE-160` | 충돌 감사 기록 | P0 | `adapter` | `unit-tested` | No |
| `CORE-161` | 조직별 문서 격리 | P0 | `adapter` | `unit-tested` | No |
| `CORE-162` | 부서별 공개 문서 | P0 | `adapter` | `unit-tested` | No |
| `CORE-163` | 작성자 본인 문서 | P0 | `adapter` | `unit-tested` | No |
| `CORE-164` | 문서 소유권 이전 | P0 | `adapter` | `unit-tested` | No |
| `CORE-165` | 역할별 승인 권한 | P0 | `adapter` | `unit-tested` | No |
| `CORE-166` | 역할별 읽기 권한 | P0 | `adapter` | `unit-tested` | No |
| `CORE-167` | 역할별 편집 권한 | P0 | `adapter` | `unit-tested` | No |
| `CORE-168` | 비공개 링크 접근 거부 | P0 | `adapter` | `unit-tested` | No |
| `CORE-169` | 권한 갱신 시 세션 재검사 | P0 | `adapter` | `unit-tested` | No |
| `CORE-170` | 휴지통 권한 검사 | P0 | `adapter` | `unit-tested` | No |
| `CORE-171` | 미인증 목록 접근 | P0 | `adapter` | `unit-tested` | No |
| `CORE-172` | 미인증 파일 접근 | P0 | `adapter` | `unit-tested` | No |
| `CORE-173` | 만료 토큰 갱신 | P0 | `adapter` | `unit-tested` | No |
| `CORE-174` | 토큰 갱신 실패 처리 | P0 | `adapter` | `unit-tested` | No |
| `CORE-175` | 로그아웃 초안 정책 | P0 | `adapter` | `unit-tested` | No |
| `CORE-176` | 다른 계정 전환 시 캐시 분리 | P0 | `adapter` | `unit-tested` | No |
| `CORE-177` | 인증 상태 변경 알림 | P0 | `adapter` | `unit-tested` | No |
| `CORE-178` | 요청 CSRF 정책 | P0 | `adapter` | `unit-tested` | No |
| `CORE-179` | 권한 상향 시 재검증 | P0 | `adapter` | `unit-tested` | No |
| `CORE-180` | 권한 철회 시 저장 중단 | P0 | `adapter` | `unit-tested` | No |
| `CORE-181` | HTML 스크립트 제거 | P0 | `adapter` | `unit-tested` | No |
| `CORE-182` | HTML 이벤트 속성 제거 | P0 | `adapter` | `unit-tested` | No |
| `CORE-183` | javascript 링크 차단 | P0 | `adapter` | `unit-tested` | No |
| `CORE-184` | data URL 형식 제한 | P0 | `adapter` | `unit-tested` | No |
| `CORE-185` | 원격 그림 자동 다운로드 차단 | P0 | `adapter` | `unit-tested` | No |
| `CORE-186` | 외부 OOXML 관계 확인 | P0 | `adapter` | `unit-tested` | No |
| `CORE-187` | XML DTD 차단 | P0 | `adapter` | `unit-tested` | No |
| `CORE-188` | XML 과도 깊이 제한 | P0 | `adapter` | `unit-tested` | No |
| `CORE-189` | 이미지 디코딩 제한 | P0 | `adapter` | `unit-tested` | No |
| `CORE-190` | 파일 다운로드 이름 정규화 | P0 | `adapter` | `unit-tested` | No |
| `CORE-191` | 폴더 이름 변경 | P0 | `adapter` | `unit-tested` | No |
| `CORE-192` | 폴더 중첩 생성 | P0 | `adapter` | `unit-tested` | No |
| `CORE-193` | 폴더 순환 이동 거부 | P0 | `adapter` | `unit-tested` | No |
| `CORE-194` | 폴더 삭제 확인 | P0 | `adapter` | `unit-tested` | No |
| `CORE-195` | 문서 폴더 다중 이동 | P0 | `adapter` | `unit-tested` | No |
| `CORE-196` | 문서 다중 휴지통 | P0 | `adapter` | `unit-tested` | No |
| `CORE-197` | 문서 다중 복원 | P0 | `adapter` | `unit-tested` | No |
| `CORE-198` | 휴지통 영구삭제 확인 | P0 | `adapter` | `unit-tested` | No |
| `CORE-199` | 최근 목록 제거 | P0 | `adapter` | `unit-tested` | No |
| `CORE-200` | 태그 메타데이터 | P0 | `adapter` | `unit-tested` | No |
| `CORE-201` | 제목 부분 일치 | P1 | `adapter` | `unit-tested` | No |
| `CORE-202` | 확장자 필터 | P1 | `adapter` | `unit-tested` | No |
| `CORE-203` | 작성자 필터 | P1 | `adapter` | `unit-tested` | No |
| `CORE-204` | 부서 필터 | P1 | `adapter` | `unit-tested` | No |
| `CORE-205` | 수정일 기간 필터 | P1 | `adapter` | `unit-tested` | No |
| `CORE-206` | 즐겨찾기 필터 | P1 | `adapter` | `unit-tested` | No |
| `CORE-207` | 파일 크기 정렬 | P1 | `adapter` | `unit-tested` | No |
| `CORE-208` | 수정일 정렬 | P1 | `adapter` | `unit-tested` | No |
| `CORE-209` | 제목 정렬 | P1 | `adapter` | `unit-tested` | No |
| `CORE-210` | 검색 페이지네이션 | P1 | `adapter` | `unit-tested` | No |
| `CORE-211` | 버전 이름 메모 | P1 | `adapter` | `unit-tested` | No |
| `CORE-212` | 버전 목록 페이지네이션 | P1 | `adapter` | `unit-tested` | No |
| `CORE-213` | 버전 파일 다운로드 | P1 | `adapter` | `unit-tested` | No |
| `CORE-214` | 버전 이력 보존 한도 | P1 | `adapter` | `unit-tested` | No |
| `CORE-215` | 복원 사유 기록 | P1 | `adapter` | `unit-tested` | No |
| `CORE-216` | 상신 전 문서 해시 고정 | P1 | `adapter` | `unit-tested` | No |
| `CORE-217` | 상신 중 편집 분리 | P1 | `adapter` | `unit-tested` | No |
| `CORE-218` | 결재 대기 표시 | P1 | `adapter` | `unit-tested` | No |
| `CORE-219` | 결재 취소 정책 | P1 | `adapter` | `unit-tested` | No |
| `CORE-220` | 승인 문서 읽기 전용 미리보기 | P1 | `adapter` | `unit-tested` | No |
| `CORE-221` | 사용자 필드 정의 | P1 | `adapter` | `unit-tested` | No |
| `CORE-222` | 필수 바인딩 검사 | P1 | `adapter` | `unit-tested` | No |
| `CORE-223` | 기본값 바인딩 | P1 | `adapter` | `unit-tested` | No |
| `CORE-224` | 날짜 형식 바인딩 | P1 | `adapter` | `unit-tested` | No |
| `CORE-225` | 통화 형식 바인딩 | P1 | `adapter` | `unit-tested` | No |
| `CORE-226` | 숫자 형식 바인딩 | P1 | `adapter` | `unit-tested` | No |
| `CORE-227` | XLSX 이름 범위 바인딩 | P1 | `adapter` | `unit-tested` | No |
| `CORE-228` | DOCX 콘텐츠 컨트롤 바인딩 | P1 | `adapter` | `unit-tested` | No |
| `CORE-229` | PPTX 자리표시자 바인딩 | P1 | `adapter` | `unit-tested` | No |
| `CORE-230` | 바인딩 보고서 생성 | P1 | `adapter` | `unit-tested` | No |
| `CORE-231` | 리본 명령 검색 | P1 | `adapter` | `unit-tested` | No |
| `CORE-232` | 명령 검색 키워드 한글 | P1 | `adapter` | `unit-tested` | No |
| `CORE-233` | 명령 검색 영문 별칭 | P1 | `adapter` | `unit-tested` | No |
| `CORE-234` | 명령 상태 disabled 사유 | P1 | `adapter` | `unit-tested` | No |
| `CORE-235` | 권한 거부 오류 피드백 | P1 | `adapter` | `unit-tested` | No |
| `CORE-236` | 현재 탭 명령 라우팅 | P1 | `adapter` | `unit-tested` | No |
| `CORE-237` | 비활성 탭 명령 차단 | P1 | `adapter` | `unit-tested` | No |
| `CORE-238` | IME 중 단축키 무시 | P1 | `adapter` | `unit-tested` | No |
| `CORE-239` | 텍스트 입력 중 단축키 분리 | P1 | `adapter` | `unit-tested` | No |
| `CORE-240` | 명령 실행 취소 트랜잭션 합치기 | P1 | `adapter` | `unit-tested` | No |
| `CORE-241` | 탭 순서 | P1 | `adapter` | `unit-tested` | No |
| `CORE-242` | 포커스 링 | P1 | `adapter` | `unit-tested` | No |
| `CORE-243` | 대화상자 포커스 가두기 | P1 | `adapter` | `unit-tested` | No |
| `CORE-244` | 대화상자 종료 후 포커스 복구 | P1 | `adapter` | `unit-tested` | No |
| `CORE-245` | 입력 오류 안내 | P1 | `adapter` | `unit-tested` | No |
| `CORE-246` | 툴팁 키보드 접근 | P1 | `adapter` | `unit-tested` | No |
| `CORE-247` | 상태 알림 읽기 | P1 | `adapter` | `unit-tested` | No |
| `CORE-248` | 스케일 200% 화면 | P1 | `adapter` | `unit-tested` | No |
| `CORE-249` | 고대비 상태 아이콘 | P1 | `adapter` | `unit-tested` | No |
| `CORE-250` | 모션 감소 설정 | P1 | `adapter` | `unit-tested` | No |
| `CORE-251` | PDF 메타데이터 | P1 | `adapter` | `unit-tested` | No |
| `CORE-252` | 글꼴 임베딩 허용 확인 | P1 | `adapter` | `unit-tested` | No |
| `CORE-253` | 글꼴 대체 기록 | P1 | `adapter` | `unit-tested` | No |
| `CORE-254` | PDF 페이지 크기 | P1 | `adapter` | `unit-tested` | No |
| `CORE-255` | PDF 페이지 순서 | P1 | `adapter` | `unit-tested` | No |
| `CORE-256` | 인쇄 배율 | P1 | `adapter` | `unit-tested` | No |
| `CORE-257` | 프린터 오류 안내 | P1 | `adapter` | `unit-tested` | No |
| `CORE-258` | 출력 취소 | P1 | `adapter` | `unit-tested` | No |
| `CORE-259` | 부분 출력 파일 정리 | P1 | `adapter` | `unit-tested` | No |
| `CORE-260` | 대용량 PDF 진행 표시 | P1 | `adapter` | `unit-tested` | No |
| `CORE-261` | 동일 문단 동시 삽입 | P2 | `adapter` | `unit-tested` | No |
| `CORE-262` | 겹치는 텍스트 동시 삭제 | P2 | `adapter` | `unit-tested` | No |
| `CORE-263` | 동일 셀 동시 입력 | P2 | `adapter` | `unit-tested` | No |
| `CORE-264` | 다른 셀 동시 입력 | P2 | `adapter` | `unit-tested` | No |
| `CORE-265` | 동일 개체 동시 이동 | P2 | `adapter` | `unit-tested` | No |
| `CORE-266` | 슬라이드 동시 삭제 정책 | P2 | `adapter` | `unit-tested` | No |
| `CORE-267` | 순서 변경 충돌 | P2 | `adapter` | `unit-tested` | No |
| `CORE-268` | 중복 원격 메시지 제거 | P2 | `adapter` | `unit-tested` | No |
| `CORE-269` | 역순 메시지 처리 | P2 | `adapter` | `unit-tested` | No |
| `CORE-270` | 연결 재시도 backoff | P2 | `adapter` | `unit-tested` | No |
| `CORE-271` | 유휴 사용자 접속 만료 | P2 | `adapter` | `unit-tested` | No |
| `CORE-272` | 동일 사용자 다중 창 | P2 | `adapter` | `unit-tested` | No |
| `CORE-273` | 참가자 표시 이름 변경 | P2 | `adapter` | `unit-tested` | No |
| `CORE-274` | 커서 색상 할당 | P2 | `adapter` | `unit-tested` | No |
| `CORE-275` | 원격 선택 해제 | P2 | `adapter` | `unit-tested` | No |
| `CORE-276` | 접속 끊긴 사용자 제거 | P2 | `adapter` | `unit-tested` | No |
| `CORE-277` | 서버 승인 전 로컬 변경 표시 | P2 | `adapter` | `unit-tested` | No |
| `CORE-278` | 잘못된 원격 메시지 거부 | P2 | `adapter` | `unit-tested` | No |
| `CORE-279` | 세션 버전 불일치 알림 | P2 | `adapter` | `unit-tested` | No |
| `CORE-280` | 동기화 상태 상세 표시 | P2 | `adapter` | `unit-tested` | No |
| `CORE-281` | DOCX 엔진 지연 로딩 | P0 | `adapter` | `unit-tested` | No |
| `CORE-282` | XLSX 엔진 지연 로딩 | P0 | `adapter` | `unit-tested` | No |
| `CORE-283` | PPTX 엔진 지연 로딩 | P0 | `adapter` | `unit-tested` | No |
| `CORE-284` | WASM 초기화 실패 재시도 | P0 | `adapter` | `unit-tested` | No |
| `CORE-285` | Worker 통신 타임아웃 | P0 | `adapter` | `unit-tested` | No |
| `CORE-286` | Worker 종료 핸들 해제 | P0 | `adapter` | `unit-tested` | No |
| `CORE-287` | 문서 닫기 메모리 반환 | P0 | `adapter` | `unit-tested` | No |
| `CORE-288` | 큰 문서 스크롤 프레임 측정 | P0 | `adapter` | `unit-tested` | No |
| `CORE-289` | 자동 저장 메인 스레드 정체 측정 | P0 | `adapter` | `unit-tested` | No |
| `CORE-290` | 브라우저 장시간 세션 안정성 | P0 | `adapter` | `unit-tested` | No |
| `CORE-291` | 문서 fixture 익명화 | P0 | `adapter` | `unit-tested` | No |
| `CORE-292` | 기준 Office 버전 기록 | P0 | `adapter` | `unit-tested` | No |
| `CORE-293` | 폰트 파일 버전 고정 | P0 | `adapter` | `unit-tested` | No |
| `CORE-294` | 로캘 시간대 고정 | P0 | `adapter` | `unit-tested` | No |
| `CORE-295` | 비교 허용오차 명시 | P0 | `adapter` | `unit-tested` | No |
| `CORE-296` | 무작위 시드 고정 | P0 | `adapter` | `unit-tested` | No |
| `CORE-297` | 실패 스크린샷 기록 | P0 | `adapter` | `unit-tested` | No |
| `CORE-298` | OOXML 구조 diff 보고 | P0 | `adapter` | `unit-tested` | No |
| `CORE-299` | 실패 기능 ID 자동 연결 | P0 | `adapter` | `unit-tested` | No |
| `CORE-300` | 회귀 테스트 변경 승인 | P0 | `adapter` | `unit-tested` | No |
| `DOCX-001` | 한글 본문 입력·UTF-8 직렬화 및 실행취소/다시실행 | P0 | `native` | `unit-tested` | No |
| `DOCX-011` | 글꼴 선택 | P0 | `native` | `unit-tested` | No |
| `DOCX-021` | 고급 문자 및 한글 조판 (자간 w:spacing · 장평 w:w) | P1 | `adapter` | `roundtrip-tested` | No |
| `DOCX-031` | 왼쪽 정렬 | P0 | `native` | `unit-tested` | No |
| `DOCX-041` | 문단 흐름 제어 (w:keepNext / w:widowControl) | P1 | `adapter` | `unit-tested` | No |
| `DOCX-051` | 기본 본문 스타일 | P0 | `native` | `unit-tested` | No |
| `DOCX-061` | 글머리 기호 | P0 | `native` | `unit-tested` | No |
| `DOCX-071` | 페이지 기본 설정 (용지 방향 및 여백 프리셋) | P0 | `adapter` | `unit-tested` | No |
| `DOCX-087` | 다단 설정 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-091` | 머리글 삽입 | P0 | `adapter` | `unit-tested` | No |
| `DOCX-097` | 페이지 번호 | P0 | `adapter` | `unit-tested` | No |
| `DOCX-101` | 표 삽입 | P0 | `native` | `unit-tested` | No |
| `DOCX-111` | 표 열 너비 및 셀 레이아웃 (w:tcW) | P0 | `native` | `unit-tested` | No |
| `DOCX-121` | 표 서식·셀 음영·머리글 행 반복 (w:shd / w:tblHeader / w:cantSplit) | P1 | `adapter` | `unit-tested` | No |
| `DOCX-131` | 그림 삽입 | P0 | `native` | `implemented` | No |
| `DOCX-141` | 부동 그림(wp:anchor) 보존 및 감사 | P1 | `extend-engine` | `preserve-only` | No |
| `DOCX-147` | 개체 대체 텍스트 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-151` | 하이퍼링크 및 책갈피 감사 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-161` | 자동 목차 생성 | P1 | `native` | `implemented` | No |
| `DOCX-166` | 개요 탐색 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-171` | 각주 삽입 및 직렬화 (word/footnotes.xml) | P1 | `adapter` | `unit-tested` | No |
| `DOCX-181` | 동적 필드 코드 (PAGE / NUMPAGES) | P1 | `adapter` | `unit-tested` | No |
| `DOCX-191` | 검토 메모 범위 감사 및 사이드바 연동 (w:commentRangeStart) | P1 | `native` | `unit-tested` | No |
| `DOCX-201` | 변경 추적 마커 감사 및 승인/거부 연동 (w:ins / w:del) | P1 | `native` | `unit-tested` | No |
| `DOCX-211` | 콘텐츠 컨트롤(<w:sdt>) 보존 및 감사 | P1 | `native` | `preserve-only` | No |
| `DOCX-221` | 템플릿 바인딩 및 교적·통화 데이터 병합 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-231` | 특수 문서 요소(OMML 수식·워터마크) 감사 및 안전 보존 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-246` | 단어 수 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-247` | 문자 수 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-250` | 문서 비교 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-251` | 한글 완성형 | P0 | `native` | `unit-tested` | No |
| `DOCX-252` | 한글 자모 결합 | P0 | `native` | `unit-tested` | No |
| `DOCX-253` | 이모지 ZWJ | P0 | `native` | `unit-tested` | No |
| `DOCX-254` | 이모지 피부톤 | P0 | `native` | `unit-tested` | No |
| `DOCX-255` | 서로게이트 쌍 | P0 | `native` | `unit-tested` | No |
| `DOCX-256` | 결합 악센트 | P0 | `native` | `unit-tested` | No |
| `DOCX-257` | 한글·영문 혼합 | P0 | `native` | `unit-tested` | No |
| `DOCX-258` | 탭 문자 | P0 | `native` | `unit-tested` | No |
| `DOCX-259` | 줄 끝 공백 | P0 | `native` | `unit-tested` | No |
| `DOCX-260` | 연속 공백 | P0 | `native` | `unit-tested` | No |
| `DOCX-261` | 조합 시작 | P0 | `adapter` | `unit-tested` | No |
| `DOCX-262` | 조합 업데이트 | P0 | `adapter` | `unit-tested` | No |
| `DOCX-263` | 조합 확정 | P0 | `adapter` | `unit-tested` | No |
| `DOCX-264` | 조합 취소 | P0 | `adapter` | `unit-tested` | No |
| `DOCX-265` | 조합 중 방향키 | P0 | `adapter` | `unit-tested` | No |
| `DOCX-266` | 조합 중 백스페이스 | P0 | `adapter` | `unit-tested` | No |
| `DOCX-267` | 선택 영역 조합 치환 | P0 | `adapter` | `unit-tested` | No |
| `DOCX-268` | 표 셀 조합 | P0 | `adapter` | `unit-tested` | No |
| `DOCX-269` | 머리글 조합 | P0 | `adapter` | `unit-tested` | No |
| `DOCX-270` | 텍스트 상자 조합 | P0 | `adapter` | `unit-tested` | No |
| `DOCX-271` | RTL 문단 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-272` | RTL 런 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-273` | 아랍어 혼합 숫자 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-274` | 히브리어 혼합 라틴 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-275` | 동아시아 세로쓰기 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-276` | 세로쓰기 라틴 회전 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-277` | 미러링 괄호 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-278` | 양방향 선택 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-279` | 양방향 목록 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-280` | 방향 전환 내보내기 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-281` | 단일 밑줄 렌더 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-282` | 단어만 밑줄 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-283` | 이중 밑줄 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-284` | 굵은 밑줄 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-285` | 점선 밑줄 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-286` | 긴 파선 밑줄 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-287` | 물결 밑줄 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-288` | 이중 물결 밑줄 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-289` | 밑줄 테마색 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-290` | 혼합 밑줄 상태 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-291` | ascii 글꼴 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-292` | hAnsi 글꼴 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-293` | eastAsia 글꼴 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-294` | cs 글꼴 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-295` | 테마 major 글꼴 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-296` | 테마 minor 글꼴 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-297` | 복합 스크립트 크기 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-298` | 복합 스크립트 굵게 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-299` | 복합 스크립트 기울임 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-300` | 글꼴 이름 별칭 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-301` | 글자 압축 간격 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-302` | 글자 확장 간격 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-303` | 최소 커닝 크기 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-304` | 좁은 장평 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-305` | 넓은 장평 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-306` | 기준선 양수 이동 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-307` | 기준선 음수 이동 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-308` | 런별 언어 태그 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-309` | 전각·반각 폭 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-310` | 고급 문자 서식 지우기 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-311` | 문단·문자 연결 스타일 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-312` | 표 스타일 연결 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-313` | 목록 스타일 연결 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-314` | 기본 문자 스타일 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-315` | 기본 표 스타일 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-316` | 스타일 순환 참조 거부 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-317` | 스타일 ID 이름 충돌 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-318` | 스타일 숨김 플래그 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-319` | 빠른 스타일 순서 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-320` | 사용 중 스타일 필터 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-321` | 기본 글자 크기 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-322` | 기본 문단 간격 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-323` | 기본 글꼴 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-324` | 기본 줄 높이 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-325` | 정의되지 않은 스타일 fallback | P1 | `adapter` | `unit-tested` | No |
| `DOCX-326` | 잠재 스타일 활성 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-327` | 스타일 목록 우선순위 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-328` | 스타일 잠금 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-329` | 서식 제한 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-330` | 스타일 갤러리 사용자 지정 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-331` | 번호 1부터 시작 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-332` | 사용자 시작 번호 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-333` | 상위 수준 재시작 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-334` | 다단계 법률 번호 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-335` | 그림 글머리 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-336` | 사용자 기호 글머리 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-337` | 번호 접두사 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-338` | 번호 접미사 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-339` | 번호 정렬 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-340` | 목록 텍스트 탭 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-341` | 같은 스타일 간격 억제 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-342` | 자동 문단 앞 간격 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-343` | 자동 문단 뒤 간격 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-344` | 절대 줄 높이 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-345` | 최소 줄 높이 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-346` | 줄 간격 배수 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-347` | 문단 격자 맞춤 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-348` | 라인 간격 예외 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-349` | 문단 음수 들여쓰기 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-350` | 여백 내 정렬 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-351` | 사용자 탭 추가 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-352` | 탭 위치 수정 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-353` | 개별 탭 삭제 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-354` | 상속 탭 지우기 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-355` | 기본 탭 간격 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-356` | 막대 탭 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-357` | 점 채움 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-358` | 파선 채움 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-359` | 밑줄 채움 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-360` | 소수점 기준 로캘 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-361` | 책 접기 여백 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-362` | 제본 위치 우측 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-363` | 상단 제본 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-364` | 첫 장 별도 여백 정책 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-365` | 문서 격자 문자 피치 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-366` | 문서 격자 줄 피치 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-367` | 세로 위 맞춤 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-368` | 세로 가운데 맞춤 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-369` | 세로 아래 맞춤 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-370` | 세로 분산 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-371` | 전체 문서 줄 번호 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-372` | 구역별 줄 번호 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-373` | 페이지별 줄 번호 재시작 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-374` | 연속 줄 번호 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-375` | 시작 번호 설정 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-376` | 번호 증가 간격 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-377` | 본문과 번호 거리 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-378` | 문단 줄 번호 숨기기 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-379` | 줄 번호 인쇄 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-380` | 표 및 각주 제외 정책 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-381` | 구역별 용지 크기 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-382` | 구역별 여백 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-383` | 구역별 제본 여백 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-384` | 구역별 단 간격 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-385` | 구역별 페이지 번호 형식 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-386` | 로마자 페이지 번호 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-387` | 장 번호 포함 쪽번호 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-388` | 구역별 세로 방향 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-389` | 연속 구역 단 균형 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-390` | 구역 재배치 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-391` | 머리글 이미지 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-392` | 바닥글 표 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-393` | 머리글 필드 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-394` | 바닥글 탭 배치 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-395` | 머리글 링크 변경 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-396` | 바닥글 링크 변경 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-397` | 첫 쪽 번호 숨김 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-398` | 홀수 머리글 이미지 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-399` | 짝수 바닥글 문구 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-400` | 구역별 머리글 제거 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-401` | 혼합 폭 셀 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-402` | 백분율 셀 폭 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-403` | 고정 셀 폭 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-404` | auto 셀 폭 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-405` | 표 폭 초과 정책 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-406` | 행 높이 자동 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-407` | 행 최소 높이 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-408` | 정확 행 높이 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-409` | 표 셀 간격 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-410` | 표 들여쓰기 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-411` | 인라인 표 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-412` | 부동 표 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-413` | 표 텍스트 감싸기 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-414` | 표 가로 절대 위치 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-415` | 표 세로 절대 위치 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-416` | 표 기준 페이지 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-417` | 표 기준 여백 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-418` | 표 겹침 방지 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-419` | 표 앵커 이동 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-420` | 표 옆 문단 흐름 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-421` | 위쪽 테두리 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-422` | 아래쪽 테두리 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-423` | 왼쪽 테두리 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-424` | 오른쪽 테두리 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-425` | 대각선 하향 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-426` | 대각선 상향 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-427` | 이중 테두리 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-428` | 점선 테두리 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-429` | 테마색 테두리 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-430` | 인접 셀 테두리 충돌 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-431` | 첫 열 강조 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-432` | 마지막 열 강조 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-433` | 마지막 행 강조 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-434` | 홀수 행 밴딩 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-435` | 짝수 행 밴딩 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-436` | 홀수 열 밴딩 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-437` | 짝수 열 밴딩 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-438` | 왼쪽 위 모서리 스타일 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-439` | 오른쪽 아래 모서리 스타일 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-440` | 밴드 크기 설정 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-441` | 행 복제 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-442` | 열 복제 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-443` | 셀 영역 선택 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-444` | 행 전체 선택 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-445` | 열 전체 선택 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-446` | 표 전체 선택 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-447` | 표 나누기 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-448` | 표 결합 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-449` | 텍스트를 표로 변환 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-450` | 표를 텍스트로 변환 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-451` | 표 행 텍스트 정렬 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-452` | 표 행 숫자 정렬 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-453` | 표 행 날짜 정렬 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-454` | 다중 열 키 정렬 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-455` | 표 헤더 제외 정렬 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-456` | 표에 수식 SUM | P1 | `adapter` | `unit-tested` | No |
| `DOCX-457` | 표에 수식 AVERAGE | P1 | `adapter` | `unit-tested` | No |
| `DOCX-458` | 표 수식 재계산 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-459` | 병합 셀 정렬 제한 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-460` | 표 셀 서식 복사 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-461` | 위아래 감싸기 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-462` | through 감싸기 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-463` | 감싸기 좌측만 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-464` | 감싸기 우측만 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-465` | 큰 쪽 감싸기 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-466` | 상단 감싸기 거리 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-467` | 하단 감싸기 거리 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-468` | 좌측 감싸기 거리 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-469` | 우측 감싸기 거리 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-470` | 감싸기 윤곽 편집 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-471` | 열 기준 가로 위치 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-472` | 페이지 기준 가로 위치 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-473` | 문자 기준 가로 위치 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-474` | 여백 기준 가로 위치 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-475` | 문단 기준 세로 위치 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-476` | 줄 기준 세로 위치 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-477` | 페이지 기준 세로 위치 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-478` | 앵커 잠금 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-479` | 텍스트와 함께 이동 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-480` | 페이지 위치 고정 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-481` | PNG 삽입 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-482` | JPEG 삽입 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-483` | GIF 정지 표현 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-484` | SVG 지원 표현 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-485` | EMF 보존 및 fallback | P1 | `adapter` | `unit-tested` | No |
| `DOCX-486` | 가로 반전 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-487` | 세로 반전 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-488` | 자르기 좌우 비율 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-489` | 자르기 상하 비율 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-490` | 그림 재설정 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-491` | 밝기 조정 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-492` | 대비 조정 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-493` | 회색조 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-494` | 흑백 이미지 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-495` | 색조 변경 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-496` | 외부 그림자 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-497` | 내부 그림자 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-498` | 광선 효과 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-499` | 부드러운 가장자리 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-500` | 그림 스타일 프리셋 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-501` | 직선 도형 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-502` | 둥근 사각형 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-503` | 삼각형 도형 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-504` | 마름모 도형 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-505` | 말풍선 도형 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-506` | 블록 화살표 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-507` | 자유형 경로 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-508` | 텍스트 상자 연결 보존 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-509` | 텍스트 상자 수직 정렬 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-510` | 텍스트 상자 여백 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-511` | 도형 다중 선택 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-512` | 도형 그룹화 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-513` | 도형 그룹 해제 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-514` | 앞으로 한 단계 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-515` | 뒤로 한 단계 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-516` | 맨 앞으로 배치 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-517` | 맨 뒤로 배치 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-518` | 가로 정렬 다중 도형 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-519` | 세로 정렬 다중 도형 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-520` | 선택 창 탐색 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-521` | 이메일 링크 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-522` | 파일 링크 안전 확인 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-523` | 페이지 내 제목 링크 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-524` | 북마크 이름 변경 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-525` | 북마크 삭제 정책 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-526` | 북마크 중첩 범위 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-527` | REF 텍스트 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-528` | PAGEREF 쪽번호 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-529` | NOTEREF 각주 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-530` | 상호 참조 대상 삭제 오류 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-531` | DOCPROPERTY | P1 | `adapter` | `unit-tested` | No |
| `DOCX-532` | FILENAME 경로 옵션 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-533` | AUTHOR | P1 | `adapter` | `unit-tested` | No |
| `DOCX-534` | TITLE | P1 | `adapter` | `unit-tested` | No |
| `DOCX-535` | SUBJECT | P1 | `adapter` | `unit-tested` | No |
| `DOCX-536` | SAVEDATE | P1 | `adapter` | `unit-tested` | No |
| `DOCX-537` | CREATEDATE | P1 | `adapter` | `unit-tested` | No |
| `DOCX-538` | PRINTDATE | P1 | `adapter` | `unit-tested` | No |
| `DOCX-539` | SECTION | P1 | `adapter` | `unit-tested` | No |
| `DOCX-540` | SECTIONPAGES | P1 | `adapter` | `unit-tested` | No |
| `DOCX-541` | DOCPROPERTY 사용자 속성 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-542` | IF 조건 필드 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-543` | SEQ 재시작 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-544` | STYLEREF 제목 참조 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-545` | LISTNUM 번호 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-546` | NUMWORDS 단어 수 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-547` | NUMCHARS 문자 수 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-548` | QUOTE 텍스트 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-549` | HYPERLINK 필드 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-550` | FORMULA 표 계산 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-551` | 목차 제목 포함 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-552` | 목차 사용자 스타일 매핑 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-553` | 목차 탭 채움선 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-554` | 목차 쪽번호 숨김 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-555` | 목차 레벨별 서식 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-556` | 목차 일부 수준 갱신 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-557` | 목차 전체 갱신 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-558` | 목차 앞뒤 문단 유지 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-559` | 표 목차 생성 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-560` | 수동 목차 편집 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-561` | 색인 항목 표시 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-562` | 하위 색인 항목 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-563` | 교차 색인 참조 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-564` | 색인 페이지 범위 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-565` | 색인 알파벳 구분 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-566` | 색인 정렬 로캘 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-567` | 색인 생성 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-568` | 색인 새로고침 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-569` | 인용 원본 연결 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-570` | 참고문헌 목록 보존 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-571` | 각주 구분선 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-572` | 각주 연속 구분선 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-573` | 각주 이어짐 안내 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-574` | 본문 참조 위첨자 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-575` | 각주 번호 시작값 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-576` | 각주 사용자 기호 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-577` | 미주 번호 시작값 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-578` | 미주 구분선 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-579` | 각주 긴 문단 분할 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-580` | 각주 존재 쪽 재조판 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-581` | 변경 추적 작성자 구분 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-582` | 변경 추적 타임스탬프 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-583` | 추적 표 행 삽입 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-584` | 추적 표 행 삭제 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-585` | 추적 셀 병합 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-586` | 추적 문단 나누기 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-587` | 추적 문단 병합 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-588` | 추적 스타일 변경 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-589` | 특정 작성자 변경 필터 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-590` | 변경 목록 탐색 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-591` | 단일 삽입점 댓글 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-592` | 문자 범위 댓글 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-593` | 여러 문단 댓글 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-594` | 표 셀 댓글 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-595` | 댓글 중첩 선택 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-596` | 댓글 앵커 문자 삭제 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-597` | 댓글 작성자 변경 정책 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-598` | 댓글 시간 표시 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-599` | 댓글 인쇄 선택 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-600` | 댓글 미지원 확장 보존 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-601` | 컨트롤 placeholder | P1 | `adapter` | `unit-tested` | No |
| `DOCX-602` | 컨트롤 기본값 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-603` | 필수 입력 검사 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-604` | 길이 제한 제품 정책 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-605` | 중복 태그 경고 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-606` | 읽기 전용 컨트롤 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-607` | 컨트롤 내부만 편집 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-608` | 컨트롤 삭제 허용 설정 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-609` | 반복 섹션 컨트롤 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-610` | XML 매핑 누락 처리 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-611` | CSV 병합 소스 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-612` | XLSX 병합 소스 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-613` | 빈 필드 처리 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-614` | 숫자 병합 형식 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-615` | 날짜 병합 형식 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-616` | IF 병합 조건 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-617` | NEXT 레코드 이동 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-618` | 병합 미리보기 탐색 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-619` | 병합 대상 제외 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-620` | 레코드별 파일 저장 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-621` | 서식 제한 보호 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-622` | 읽기 전용 보호 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-623` | 댓글만 허용 보호 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-624` | 추적 변경만 허용 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-625` | 양식 채우기 제한 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-626` | 편집 허용 영역 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-627` | 보호 문서 열기 경고 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-628` | 보호 속성 보존 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-629` | 지원 보호 해제 확인 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-630` | 보호된 콘텐츠 복사 정책 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-631` | 적분 수식 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-632` | 합계 수식 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-633` | 곱 수식 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-634` | 극한 수식 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-635` | 로그 함수 수식 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-636` | 삼각함수 수식 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-637` | 괄호 수식 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-638` | 악센트 수식 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-639` | 연립 수식 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-640` | 수식 배열 줄맞춤 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-641` | 상하 첨자 동시 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-642` | 좌측 첨자 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-643` | 벌어진 괄호 자동 크기 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-644` | 수식 분수 선 없음 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-645` | 수식 누적 분수 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-646` | 수식 루트 차수 숨김 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-647` | 수식 텍스트 런 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-648` | 수식 스타일 정상·기울임 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-649` | 인라인 수식 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-650` | 독립 수식 문단 | P2 | `adapter` | `unit-tested` | No |
| `DOCX-651` | 선택 문단 출력 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-652` | 현재 쪽 출력 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-653` | 쪽 범위 출력 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-654` | 홀수 쪽 출력 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-655` | 짝수 쪽 출력 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-656` | 역순 출력 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-657` | 한 장에 두 쪽 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-658` | 주석 포함 출력 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-659` | 숨김 텍스트 출력 선택 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-660` | 배경 그림 출력 선택 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-661` | 긴 단어 줄바꿈 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-662` | 긴 URL 줄바꿈 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-663` | 줄바꿈 불가 공백 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-664` | 줄바꿈 불가 하이픈 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-665` | 소프트 하이픈 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-666` | 한글 조사 줄바꿈 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-667` | 이미지 인라인 줄높이 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-668` | 표 다음 빈 문단 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-669` | 구역 끝 페이지 계산 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-670` | 빈 마지막 페이지 정책 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-671` | 문서 언어 지정 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-672` | 선택 텍스트 언어 지정 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-673` | 맞춤법 검사 제외 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-674` | 사용자 사전 추가 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-675` | 사용자 사전 제거 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-676` | 맞춤법 무시 1회 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-677` | 맞춤법 모두 무시 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-678` | 자동 고침 예외 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-679` | 스마트 따옴표 설정 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-680` | 대문자 자동 고침 설정 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-681` | 대소문자 구분 찾기 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-682` | 단어 전체 일치 찾기 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-683` | 와일드카드 찾기 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-684` | 문단 기호 찾기 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-685` | 탭 문자 찾기 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-686` | 서식 조건 찾기 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-687` | 선택 영역 바꾸기 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-688` | 모두 바꾸기 개수 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-689` | 머리글 찾기 선택 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-690` | 각주 찾기 선택 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-691` | DOCX 템플릿 열기 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-692` | DOCM 실행 없이 읽기 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-693` | DOCM 매크로 파트 보존 정책 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-694` | RTF 가져오기 제한 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-695` | TXT 가져오기 인코딩 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-696` | HTML 가져오기 정제 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-697` | HTML 내보내기 의미 태그 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-698` | 제목 수준 접근성 검사 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-699` | 표 헤더 접근성 검사 | P1 | `adapter` | `unit-tested` | No |
| `DOCX-700` | 읽기 순서 검토 | P1 | `adapter` | `unit-tested` | No |
| `PPTX-001` | 새 슬라이드 | P0 | `native` | `unit-tested` | No |
| `PPTX-011` | 와이드 화면 | P0 | `adapter` | `unit-tested` | No |
| `PPTX-012` | 표준 화면 | P0 | `adapter` | `unit-tested` | No |
| `PPTX-013` | 슬라이드 크기·화면 비율(16:9 / 4:3) 감지 및 표시 | P0 | `adapter` | `unit-tested` | No |
| `PPTX-021` | 슬라이드 개체 위치·크기 변환 (a:xfrm / a:off / a:ext) | P0 | `native` | `unit-tested` | No |
| `PPTX-031` | 슬라이드 개체 정렬·균등 배분 및 격자 스냅 | P0 | `adapter` | `unit-tested` | No |
| `PPTX-041` | 개체 겹침 순서 (p:spTree Z-Order) | P1 | `native` | `unit-tested` | No |
| `PPTX-051` | 사각형 | P1 | `native` | `unit-tested` | No |
| `PPTX-061` | 선 도형 삽입 및 스타일 (prst="line") | P1 | `adapter` | `unit-tested` | No |
| `PPTX-071` | 도형 채우기 및 윤곽선 스타일 (a:prstGeom / a:solidFill) | P1 | `native` | `unit-tested` | No |
| `PPTX-081` | 텍스트 상자 삽입 및 본문 직렬화 (p:sp / p:txBody) | P0 | `native` | `unit-tested` | No |
| `PPTX-091` | 글꼴 지정 | P0 | `native` | `unit-tested` | No |
| `PPTX-101` | 슬라이드 문단 정렬 (a:pPr algn) | P0 | `native` | `unit-tested` | No |
| `PPTX-111` | 테마 배경색 및 브랜드 글꼴 검증 | P1 | `adapter` | `unit-tested` | No |
| `PPTX-121` | 슬라이드 마스터 및 레이아웃 구조 (slideMaster1 / slideLayout1) | P1 | `adapter` | `unit-tested` | No |
| `PPTX-131` | 슬라이드 그림 삽입 및 이미지 구조 (p:pic / p:blipFill) | P0 | `native` | `unit-tested` | No |
| `PPTX-141` | 슬라이드 표 삽입 및 구조 (a:tbl / a:tr / a:tc) | P1 | `native` | `unit-tested` | No |
| `PPTX-151` | 슬라이드 표 디자인·헤더 채우기·테두리 (a:tcPr) | P1 | `adapter` | `unit-tested` | No |
| `PPTX-161` | 슬라이드 네이티브 OOXML 차트 삽입 (ppt/charts/chart1.xml) | P2 | `adapter` | `unit-tested` | No |
| `PPTX-171` | 슬라이드 번호 필드 삽입 (a:fld type="slidenum") | P2 | `adapter` | `unit-tested` | No |
| `PPTX-181` | 슬라이드 하이퍼링크 추출 및 관계 매칭 (a:hlinkClick) | P2 | `adapter` | `unit-tested` | No |
| `PPTX-191` | 슬라이드 화면 전환 보존 감사 (p:transition) | P2 | `preserve-only` | `preserve-only` | No |
| `PPTX-201` | 개체 애니메이션 보존 감사 (p:timing) | P2 | `preserve-only` | `preserve-only` | No |
| `PPTX-211` | 애니메이션 세부 타임라인 보존 (p:cTn / p:par) | P2 | `preserve-only` | `preserve-only` | No |
| `PPTX-221` | 첫 장부터 발표 | P1 | `adapter` | `implemented` | No |
| `PPTX-231` | 발표자 노트 생성 | P1 | `adapter` | `unit-tested` | No |
| `PPTX-235` | 노트 인쇄 | P1 | `adapter` | `unit-tested` | No |
| `PPTX-241` | 전체 슬라이드 PDF | P1 | `adapter` | `implemented` | No |
| `PPTX-242` | 선택 슬라이드 PDF | P1 | `adapter` | `unit-tested` | No |
| `PPTX-248` | 개체 대체 텍스트 검사 | P1 | `adapter` | `unit-tested` | No |
| `PPTX-249` | 개요 보기 | P1 | `adapter` | `unit-tested` | No |
| `PPTX-250` | 전체 텍스트 찾기·바꾸기 | P1 | `adapter` | `unit-tested` | No |
| `XLSX-001` | 셀 입력·편집·지우기 및 Undo/Redo 기본 동작 | P0 | `native` | `unit-tested` | No |
| `XLSX-018` | 열 자동 맞춤 | P0 | `adapter` | `unit-tested` | No |
| `XLSX-019` | 행 숨기기 | P0 | `adapter` | `unit-tested` | No |
| `XLSX-021` | 시트 추가 | P0 | `native` | `unit-tested` | No |
| `XLSX-025` | 시트 복제 | P0 | `adapter` | `unit-tested` | No |
| `XLSX-029` | 탭 색 지정 | P0 | `adapter` | `unit-tested` | No |
| `XLSX-031` | 셀 타입 및 왕복 직렬화 (문자/숫자/불리언/날짜/수식) | P0 | `native` | `unit-tested` | No |
| `XLSX-041` | 셀 글꼴 및 채우기 스타일 (xl/styles.xml) | P0 | `native` | `unit-tested` | No |
| `XLSX-051` | 셀 정렬·줄바꿈·테두리 및 보고서 표 서식 | P0 | `adapter` | `unit-tested` | No |
| `XLSX-061` | 일반 형식 | P0 | `native` | `unit-tested` | No |
| `XLSX-071` | 산술 연산 | P0 | `native` | `unit-tested` | No |
| `XLSX-080` | 이름 정의 참조 | P0 | `adapter` | `unit-tested` | No |
| `XLSX-081` | 다중 수식 의존성 체인 계산 검증 | P0 | `native` | `unit-tested` | No |
| `XLSX-100` | 이름 관리자 | P0 | `adapter` | `unit-tested` | No |
| `XLSX-1000` | 유효성 검사만 붙여넣기 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1001` | 채우기 값만 복사 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1002` | 채우기 서식만 복사 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1003` | 채우기 서식 제외 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1004` | 사용자 목록 채우기 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1005` | 요일 채우기 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1006` | 월 이름 채우기 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1007` | 분기 숫자 채우기 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1008` | 증가율 계열 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1009` | 날짜 근무일 채우기 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-101` | SUM | P0 | `native` | `unit-tested` | No |
| `XLSX-1010` | 중간값 보간 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1011` | 셀 색상 정렬 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1012` | 글자색 정렬 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1013` | 아이콘 정렬 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1014` | 사용자 지정 목록 정렬 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1015` | 왼쪽에서 오른쪽 정렬 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1016` | 대소문자 구분 정렬 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1017` | 숫자 문자열 정렬 정책 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1018` | 빈 셀 정렬 순서 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1019` | 오류값 정렬 정책 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1020` | 병합셀 정렬 거부 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1021` | 빈 셀 필터 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1022` | 비어있지 않은 셀 필터 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1023` | 두 조건 AND | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1024` | 두 조건 OR | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1025` | 상위 N 필터 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1026` | 하위 N 필터 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1027` | 상위 백분율 필터 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1028` | 평균 초과 필터 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1029` | 셀 색 필터 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1030` | 아이콘 필터 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1031` | 오늘 필터 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1032` | 어제 필터 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1033` | 이번 주 필터 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1034` | 지난 달 필터 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1035` | 이번 분기 필터 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1036` | 올해 필터 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1037` | 날짜 그룹 트리 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1038` | 필터 재적용 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1039` | 다른 열 필터 독립 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1040` | 필터된 영역 복사 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1041` | 표 자동 확장 행 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1042` | 표 자동 확장 열 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1043` | 표 헤더 이름 중복 방지 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1044` | 표 열 이름 변경 참조 갱신 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1045` | 표 열 삭제 참조 변경 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1046` | 총계 COUNT | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1047` | 총계 AVERAGE | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1048` | 총계 MIN/MAX | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1049` | 총계 사용자 수식 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-1050` | 표 자체 필터 제거 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-111` | 논리 함수 (IF/AND/IFERROR) 상태 판정 열 | P0 | `adapter` | `unit-tested` | No |
| `XLSX-121` | SUMIF | P0 | `native` | `unit-tested` | No |
| `XLSX-131` | 조회 함수 (VLOOKUP / INDEX-MATCH) 요약 행 | P0 | `adapter` | `unit-tested` | No |
| `XLSX-141` | 문자열 함수 기초 (LEFT / LEN / TRIM) | P1 | `adapter` | `unit-tested` | No |
| `XLSX-151` | 문자열 함수 확장 (TEXTJOIN / SUBSTITUTE) | P1 | `adapter` | `unit-tested` | No |
| `XLSX-161` | 날짜·시간 함수 (DATE / YEAR / MONTH) | P1 | `adapter` | `unit-tested` | No |
| `XLSX-171` | 달력 및 근무일 함수 (NETWORKDAYS / EDATE) | P1 | `adapter` | `unit-tested` | No |
| `XLSX-181` | 수학·반올림 함수 (ROUND) | P1 | `adapter` | `unit-tested` | No |
| `XLSX-191` | 수학 함수 (ABS 예산·실적 편차 절댓값) | P2 | `adapter` | `unit-tested` | No |
| `XLSX-201` | 통계 함수 (SUM / AVERAGE / MEDIAN / MIN / MAX) | P1 | `adapter` | `unit-tested` | No |
| `XLSX-211` | 정보 및 오류 함수 (ISBLANK / ISNUMBER / IFERROR) | P1 | `adapter` | `unit-tested` | No |
| `XLSX-221` | 동적 배열 수식 (_xlfn.UNIQUE 고유 목록 추출) | P2 | `adapter` | `unit-tested` | No |
| `XLSX-231` | 금융 수식 (PMT 월 상환액 계산) | P2 | `adapter` | `unit-tested` | No |
| `XLSX-241` | 열 아래로 자동 채우기 (Fill Down) | P0 | `adapter` | `unit-tested` | No |
| `XLSX-251` | 오름차순 정렬 | P0 | `adapter` | `unit-tested` | No |
| `XLSX-253` | 다중 키 정렬 | P0 | `adapter` | `unit-tested` | No |
| `XLSX-270` | 중복 제거 | P1 | `adapter` | `unit-tested` | No |
| `XLSX-271` | 목록 제한 | P1 | `adapter` | `unit-tested` | No |
| `XLSX-281` | 셀 값 비교 | P1 | `adapter` | `unit-tested` | No |
| `XLSX-291` | 세로 막대 차트 | P1 | `adapter` | `unit-tested` | No |
| `XLSX-294` | 원형 차트 | P1 | `adapter` | `unit-tested` | No |
| `XLSX-301` | 차트 데이터 분석 요약 (합계·평균·최대 점유율) | P1 | `adapter` | `unit-tested` | No |
| `XLSX-313` | 피벗 테이블 생성 (명시적 미지원 경계) | P2 | `unsupported` | `unsupported` | No |
| `XLSX-321` | 피벗 테이블 집계·표시 (명시적 미지원 경계) | P2 | `unsupported` | `unsupported` | No |
| `XLSX-331` | 피벗 슬라이서·새로고침 (명시적 미지원 경계) | P2 | `unsupported` | `unsupported` | No |
| `XLSX-341` | 첫 행 고정 | P0 | `native` | `unit-tested` | No |
| `XLSX-344` | 틀 고정 해제 | P0 | `adapter` | `unit-tested` | No |
| `XLSX-347` | 눈금선 표시 | P0 | `adapter` | `unit-tested` | No |
| `XLSX-351` | 인쇄 영역 | P0 | `native` | `unit-tested` | No |
| `XLSX-358` | 제목 행 반복 | P0 | `adapter` | `unit-tested` | No |
| `XLSX-363` | 시트 보호 | P1 | `adapter` | `unit-tested` | No |
| `XLSX-371` | CSV 열기 | P1 | `adapter` | `unit-tested` | No |
| `XLSX-372` | TSV 열기 | P1 | `adapter` | `unit-tested` | No |
| `XLSX-376` | 공백 정리 | P1 | `adapter` | `unit-tested` | No |
| `XLSX-378` | CSV 내보내기 | P1 | `adapter` | `unit-tested` | No |
| `XLSX-381` | 행 그룹화 및 개요 수준 (outlineLevel) | P2 | `adapter` | `unit-tested` | No |
| `XLSX-386` | 부분합 생성 | P2 | `adapter` | `unit-tested` | No |
| `XLSX-391` | 셀 메모 삽입 | P1 | `adapter` | `unit-tested` | No |
| `XLSX-401` | SUMSQ | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-402` | SUMX2MY2 | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-403` | SUMX2PY2 | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-404` | SUMXMY2 | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-405` | GCD | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-406` | LCM | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-407` | QUOTIENT | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-408` | SIGN | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-409` | EVEN | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-410` | ODD | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-411` | CEILING | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-412` | FLOOR | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-413` | CEILING.PRECISE | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-414` | FLOOR.PRECISE | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-415` | ISO.CEILING | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-416` | MULTINOMIAL | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-417` | FACT | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-418` | FACTDOUBLE | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-419` | COMBIN | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-420` | COMBINA | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-421` | LOG10 | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-422` | ACOS | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-423` | ASIN | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-424` | ATAN | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-425` | ATAN2 | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-426` | COT | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-427` | ACOT | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-428` | SEC | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-429` | CSC | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-430` | COTH | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-431` | SINH | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-432` | COSH | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-433` | TANH | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-434` | ASINH | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-435` | ACOSH | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-436` | ATANH | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-437` | ACOTH | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-438` | SECH | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-439` | CSCH | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-440` | ATANH 경계 정의역 | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-441` | RAND | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-442` | RANDBETWEEN | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-443` | ROMAN | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-444` | ARABIC | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-445` | BASE | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-446` | DECIMAL | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-447` | MDETERM | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-448` | MINVERSE | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-449` | MMULT | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-450` | MUNIT | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-451` | CHAR | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-452` | CODE | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-453` | UNICHAR | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-454` | UNICODE | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-455` | T | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-456` | NUMBERVALUE | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-457` | DOLLAR | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-458` | FIXED | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-459` | BAHTTEXT | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-460` | PHONETIC | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-461` | TEXTBEFORE | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-462` | TEXTAFTER | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-463` | TEXTSPLIT | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-464` | ARRAYTOTEXT | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-465` | VALUETOTEXT | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-466` | ASC | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-467` | DBCS | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-468` | UPPER / LOWER | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-469` | JIS | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-470` | FINDB | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-471` | LEFTB | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-472` | RIGHTB | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-473` | MIDB | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-474` | LENB | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-475` | REPLACEB | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-476` | SEARCHB | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-477` | REGEXTEST | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-478` | REGEXEXTRACT | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-479` | REGEXREPLACE | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-480` | DETECTLANGUAGE | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-481` | DATEVALUE | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-482` | TIMEVALUE | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-483` | DAYS360 | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-484` | WORKDAY.INTL | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-485` | NETWORKDAYS.INTL | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-486` | ISOWEEKNUM | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-487` | EDATE | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-488` | EOMONTH | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-489` | WEEKNUM | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-490` | YEARFRAC | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-491` | ADDRESS | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-492` | AREAS | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-493` | COLUMN | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-494` | COLUMNS | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-495` | ROW | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-496` | ROWS | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-497` | SHEET | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-498` | SHEETS | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-499` | FORMULATEXT | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-500` | HYPERLINK | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-501` | TAKE | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-502` | DROP | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-503` | CHOOSECOLS | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-504` | CHOOSEROWS | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-505` | TOROW | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-506` | TOCOL | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-507` | WRAPROWS | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-508` | WRAPCOLS | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-509` | EXPAND | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-510` | VSTACK | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-511` | HSTACK | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-512` | MAP | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-513` | REDUCE | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-514` | SCAN | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-515` | BYROW | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-516` | BYCOL | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-517` | MAKEARRAY | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-518` | ISOMITTED | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-519` | LAMBDA 재귀 | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-520` | LET 이름 가림 | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-521` | CELL | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-522` | INFO | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-523` | ERROR.TYPE | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-524` | ISFORMULA | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-525` | ISREF | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-526` | ISEVEN | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-527` | ISODD | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-528` | ISNONTEXT | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-529` | ISLOGICAL 참조 | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-530` | ISNUMBER 오류 입력 | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-531` | AVEDEV | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-532` | AVERAGEA | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-533` | DEVSQ | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-534` | GEOMEAN | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-535` | HARMEAN | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-536` | TRIMMEAN | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-537` | KURT | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-538` | SKEW | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-539` | SKEW.P | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-540` | STANDARDIZE | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-541` | PERCENTILE.EXC | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-542` | PERCENTRANK.INC | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-543` | PERCENTRANK.EXC | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-544` | QUARTILE.INC | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-545` | QUARTILE.EXC | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-546` | RANK.AVG | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-547` | MODE.MULT | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-548` | STDEVA | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-549` | STDEVPA | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-550` | VARA | P1 | `native` | `roundtrip-tested` | No |
| `XLSX-551` | NORM.DIST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-552` | NORM.INV | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-553` | NORM.S.DIST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-554` | NORM.S.INV | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-555` | LOGNORM.DIST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-556` | LOGNORM.INV | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-557` | EXPON.DIST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-558` | WEIBULL.DIST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-559` | BETA.DIST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-560` | BETA.INV | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-561` | GAMMA | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-562` | GAMMA.DIST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-563` | GAMMA.INV | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-564` | GAMMALN | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-565` | GAMMALN.PRECISE | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-566` | CHISQ.DIST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-567` | CHISQ.DIST.RT | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-568` | CHISQ.INV | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-569` | CHISQ.INV.RT | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-570` | CHISQ.TEST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-571` | BINOM.DIST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-572` | BINOM.DIST.RANGE | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-573` | BINOM.INV | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-574` | NEGBINOM.DIST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-575` | HYPGEOM.DIST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-576` | POISSON.DIST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-577` | PROB | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-578` | F.DIST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-579` | F.DIST.RT | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-580` | F.INV | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-581` | F.INV.RT | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-582` | F.TEST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-583` | T.DIST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-584` | T.DIST.2T | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-585` | T.DIST.RT | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-586` | T.INV | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-587` | T.INV.2T | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-588` | T.TEST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-589` | Z.TEST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-590` | CONFIDENCE.NORM | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-591` | CONFIDENCE.T | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-592` | CORREL | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-593` | PEARSON | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-594` | COVARIANCE.P | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-595` | COVARIANCE.S | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-596` | RSQ | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-597` | SLOPE | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-598` | INTERCEPT | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-599` | STEYX | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-600` | FORECAST.LINEAR | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-601` | TREND | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-602` | GROWTH | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-603` | LINEST | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-604` | LOGEST | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-605` | FORECAST.ETS | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-606` | FORECAST.ETS.CONFINT | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-607` | FORECAST.ETS.SEASONALITY | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-608` | FORECAST.ETS.STAT | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-609` | FREQUENCY | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-610` | GAUSS | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-611` | IPMT | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-612` | PPMT | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-613` | CUMIPMT | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-614` | CUMPRINC | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-615` | ISPMT | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-616` | FVSCHEDULE | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-617` | EFFECT | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-618` | NOMINAL | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-619` | PDURATION | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-620` | RRI | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-621` | XNPV | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-622` | XIRR | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-623` | MIRR | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-624` | SLN | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-625` | SYD | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-626` | DB | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-627` | DDB | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-628` | VDB | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-629` | DOLLARDE | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-630` | DOLLARFR | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-631` | ACCRINT | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-632` | ACCRINTM | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-633` | DISC | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-634` | INTRATE | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-635` | PRICEDISC | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-636` | PRICEMAT | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-637` | RECEIVED | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-638` | YIELDDISC | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-639` | YIELDMAT | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-640` | PRICE | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-641` | YIELD | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-642` | DURATION | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-643` | MDURATION | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-644` | COUPDAYBS | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-645` | COUPDAYS | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-646` | COUPDAYSNC | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-647` | COUPNCD | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-648` | COUPNUM | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-649` | COUPPCD | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-650` | TBILLEQ | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-651` | TBILLPRICE | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-652` | TBILLYIELD | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-653` | ODDFPRICE | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-654` | ODDFYIELD | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-655` | ODDLPRICE | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-656` | ODDLYIELD | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-657` | AMORDEGRC | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-658` | AMORLINC | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-659` | DISC 음수 수익률 | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-660` | IRR 복수 근 | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-661` | CONVERT | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-662` | BIN2DEC | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-663` | BIN2HEX | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-664` | BIN2OCT | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-665` | DEC2BIN | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-666` | DEC2HEX | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-667` | DEC2OCT | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-668` | HEX2BIN | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-669` | HEX2DEC | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-670` | HEX2OCT | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-671` | OCT2BIN | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-672` | OCT2DEC | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-673` | OCT2HEX | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-674` | BITAND | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-675` | BITOR | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-676` | BITXOR | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-677` | BITLSHIFT | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-678` | BITRSHIFT | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-679` | DELTA | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-680` | GESTEP | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-681` | COMPLEX | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-682` | IMABS | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-683` | IMAGINARY | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-684` | IMREAL | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-685` | IMARGUMENT | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-686` | IMCONJUGATE | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-687` | IMSUM | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-688` | IMSUB | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-689` | IMPRODUCT | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-690` | IMDIV | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-691` | IMEXP | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-692` | IMLN | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-693` | IMLOG10 | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-694` | IMLOG2 | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-695` | IMPOWER | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-696` | IMSQRT | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-697` | IMSIN | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-698` | IMCOS | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-699` | IMTAN | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-700` | IMSINH | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-701` | IMCOSH | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-702` | IMCOT | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-703` | IMSEC | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-704` | IMCSC | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-705` | IMSECH | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-706` | IMCSCH | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-707` | BESSELI | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-708` | BESSELJ | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-709` | BESSELK | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-710` | BESSELY | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-711` | DSUM | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-712` | DAVERAGE | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-713` | DCOUNT | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-714` | DCOUNTA | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-715` | DGET | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-716` | DMAX | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-717` | DMIN | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-718` | DPRODUCT | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-719` | DSTDEV | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-720` | DSTDEVP | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-721` | DVAR | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-722` | DVARP | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-723` | ERF | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-724` | ERF.PRECISE | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-725` | ERFC | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-726` | ERFC.PRECISE | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-727` | FISHER | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-728` | FISHERINV | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-729` | PHI | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-730` | VARPA | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-731` | STDEV | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-732` | STDEVP | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-733` | VAR | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-734` | VARP | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-735` | RANK | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-736` | PERCENTILE | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-737` | PERCENTRANK | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-738` | QUARTILE | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-739` | MODE | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-740` | FORECAST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-741` | BETADIST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-742` | BETAINV | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-743` | BINOMDIST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-744` | CHIDIST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-745` | CHIINV | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-746` | CHITEST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-747` | CONFIDENCE | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-748` | COVAR | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-749` | CRITBINOM | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-750` | EXPONDIST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-751` | FDIST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-752` | FINV | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-753` | FTEST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-754` | GAMMADIST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-755` | GAMMAINV | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-756` | HYPGEOMDIST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-757` | LOGINV | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-758` | LOGNORMDIST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-759` | NEGBINOMDIST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-760` | NORMDIST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-761` | NORMINV | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-762` | NORMSDIST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-763` | NORMSINV | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-764` | POISSON | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-765` | TDIST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-766` | TINV | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-767` | TTEST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-768` | WEIBULL | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-769` | ZTEST | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-770` | CEILING | P2 | `native` | `roundtrip-tested` | No |
| `XLSX-771` | CUBEMEMBER | P2 | `preserve-only` | `preserve-only` | No |
| `XLSX-772` | CUBEVALUE | P2 | `preserve-only` | `preserve-only` | No |
| `XLSX-773` | CUBESET | P2 | `preserve-only` | `preserve-only` | No |
| `XLSX-774` | CUBESETCOUNT | P2 | `preserve-only` | `preserve-only` | No |
| `XLSX-775` | CUBERANKEDMEMBER | P2 | `preserve-only` | `preserve-only` | No |
| `XLSX-776` | CUBEMEMBERPROPERTY | P2 | `preserve-only` | `preserve-only` | No |
| `XLSX-777` | CUBEKPIMEMBER | P2 | `preserve-only` | `preserve-only` | No |
| `XLSX-778` | RTD | P2 | `preserve-only` | `preserve-only` | No |
| `XLSX-779` | WEBSERVICE | P2 | `preserve-only` | `preserve-only` | No |
| `XLSX-780` | FILTERXML | P2 | `preserve-only` | `preserve-only` | No |
| `XLSX-781` | ENCODEURL | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-782` | STOCKHISTORY | P2 | `preserve-only` | `preserve-only` | No |
| `XLSX-783` | IMAGE | P2 | `preserve-only` | `preserve-only` | No |
| `XLSX-784` | TRANSLATE | P2 | `preserve-only` | `preserve-only` | No |
| `XLSX-785` | GROUPBY | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-786` | PIVOTBY | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-787` | TRIMRANGE | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-788` | GETPIVOTDATA | P2 | `preserve-only` | `preserve-only` | No |
| `XLSX-789` | FIELDVALUE | P2 | `preserve-only` | `preserve-only` | No |
| `XLSX-790` | ISERROR | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-791` | UNIQUE exactly_once | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-792` | FILTER 빈 결과 인수 | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-793` | SORTBY 다중 배열 | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-794` | XLOOKUP 역방향 검색 | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-795` | XMATCH 와일드카드 | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-796` | MATCH 근사 일치 | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-797` | VLOOKUP 근사 일치 | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-798` | HLOOKUP 근사 일치 | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-799` | INDEX 참조형 | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-800` | OFFSET 음수 이동 | P2 | `adapter` | `roundtrip-tested` | No |
| `XLSX-801` | 선행 0 문자열 고정 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-802` | 긴 숫자 텍스트 고정 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-803` | 과학 표기 자동 인식 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-804` | 큰 정수 정밀도 경고 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-805` | 소수 구분자 로캘 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-806` | 천 단위 구분자 로캘 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-807` | TRUE 텍스트와 논리 구분 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-808` | 수식처럼 보이는 텍스트 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-809` | 빈 문자열과 진짜 빈 셀 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-810` | 입력값 맨 앞 작은따옴표 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-811` | 1900 날짜 체계 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-812` | 1904 날짜 체계 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-813` | 1900 윤년 호환 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-814` | 날짜 체계 간 붙여넣기 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-815` | 음수 날짜 표시 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-816` | 시간 24시간 초과 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-817` | 시간 음수 입력 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-818` | 날짜 소수 부분 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-819` | 날짜 경계 직렬화 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-820` | 타임존 없는 날짜 저장 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-821` | 셀 내 줄바꿈 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-822` | 셀 입력 중 방향키 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-823` | 다중 셀 동일값 입력 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-824` | 연속 범위 편집 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-825` | 불연속 범위 편집 정책 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-826` | 행 전체 내용 삭제 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-827` | 열 전체 내용 삭제 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-828` | 선택 셀 서식 지우기 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-829` | 선택 셀 메모 지우기 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-830` | 선택 셀 링크 지우기 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-831` | 숨긴 행 다시 표시 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-832` | 숨긴 열 다시 표시 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-833` | 여러 행 동시 높이 변경 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-834` | 여러 열 동시 폭 변경 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-835` | 마우스 행 크기 조절 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-836` | 마우스 열 크기 조절 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-837` | 표준 행 높이 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-838` | 표준 열 너비 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-839` | 최대 행 끝 이동 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-840` | 최대 열 끝 이동 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-841` | 셀 삽입 오른쪽 이동 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-842` | 셀 삽입 아래 이동 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-843` | 셀 삭제 왼쪽 이동 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-844` | 셀 삭제 위 이동 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-845` | 행 복제 삽입 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-846` | 열 복제 삽입 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-847` | 행 드래그 이동 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-848` | 열 드래그 이동 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-849` | 숨김 행 복사 정책 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-850` | 숨김 열 복사 정책 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-851` | 시트 탭 다중 선택 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-852` | 그룹 시트 편집 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-853` | 그룹 시트 편집 해제 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-854` | 매우 숨김 시트 보존 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-855` | 시트 탭 컨텍스트 메뉴 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-856` | 시트 이름 길이 유효성 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-857` | 시트 이름 금지 문자 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-858` | 시트 이름 중복 처리 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-859` | 시트 복제 이름 충돌 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-860` | 마지막 가시 시트 삭제 거부 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-861` | 시트 간 같은 이름 스코프 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-862` | 로컬 이름 우선 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-863` | 이름 유효 문자 검사 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-864` | 이름 삭제 참조 오류 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-865` | 이름 참조 범위 수정 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-866` | 이름을 수식으로 정의 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-867` | 숨김 이름 읽기 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-868` | 이름 설명 보존 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-869` | 외부 이름 참조 보존 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-870` | 잘못된 이름 경고 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-871` | 단항 음수 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-872` | 단항 양수 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-873` | 거듭제곱 결합 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-874` | 백분율 연산 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-875` | 참조 콜론 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-876` | 참조 교집합 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-877` | 참조 합집합 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-878` | 문자열 따옴표 escape | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-879` | 시트명 인용 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-880` | 배열 리터럴 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-881` | 행 방향 상대 참조 복사 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-882` | 열 방향 상대 참조 복사 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-883` | 두 축 절대 참조 복사 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-884` | 행 절대 혼합 참조 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-885` | 열 절대 혼합 참조 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-886` | 다른 시트 이름 변경 참조 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-887` | 시트 삭제 참조 오류 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-888` | 행 삽입 범위 확장 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-889` | 열 삭제 범위 축소 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-890` | 참조 끝 경계 초과 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-891` | 빈 셀 산술 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-892` | 빈 문자열 산술 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-893` | 문자 숫자 변환 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-894` | 논리 산술 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-895` | 0으로 나눔 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-896` | 정의되지 않은 이름 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-897` | 유효하지 않은 참조 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-898` | 수치 오버플로 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-899` | 배열 크기 불일치 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-900` | 오류 전파 단락 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-901` | 자동 계산 모드 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-902` | 자동 계산 제외 데이터표 모드 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-903` | 현재 시트 계산 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-904` | 캐시 무효화 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-905` | 변경된 이름 의존성 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-906` | 삭제된 이름 의존성 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-907` | 타 시트 의존성 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-908` | 긴 의존성 체인 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-909` | 다중 의존성 분기 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-910` | 순환 참조 반복 수렴 | P0 | `adapter` | `roundtrip-tested` | No |
| `XLSX-911` | 대규모 SUM 범위 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-912` | 대규모 COUNTIF 범위 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-913` | 수십 시트 의존 그래프 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-914` | 영향 없는 셀 변경 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-915` | 수식 이동 후 그래프 수정 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-916` | 배열 결과 캐시 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-917` | 휘발성 함수 그래프 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-918` | 계산 중 취소 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-919` | 계산 Worker 오류 복구 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-920` | 재계산 진행 표시 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-921` | 스필 앵커 편집 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-922` | 스필 자식 편집 거부 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-923` | 스필 병합셀 충돌 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-924` | 스필 워크시트 경계 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-925` | 스필 테이블 내부 제한 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-926` | 스필 범위 축소 정리 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-927` | 스필 범위 확대 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-928` | 스필 참조 삭제 오류 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-929` | 암시적 교차 연산자 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-930` | 레거시 배열 범위 고정 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-931` | 수식 중 줄바꿈 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-932` | 수식 괄호 짝 강조 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-933` | 함수 도움말 열기 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-934` | 함수 인수 이동 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-935` | 범위 절대 참조 전환 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-936` | 타 시트 범위 선택 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-937` | 수식 직접 표시 복사 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-938` | 수식 결과 복사 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-939` | 수식 오류 추적 이동 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-940` | 수식 인수 구분자 로캘 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-941` | 글꼴 테마 상속 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-942` | 글꼴 색 자동 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-943` | 글자 위첨자 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-944` | 글자 아래첨자 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-945` | 회계 밑줄 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-946` | 글꼴 윤곽 보존 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-947` | 글꼴 그림자 보존 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-948` | 셀 채우기 테마색 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-949` | 셀 색조 조정 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-950` | 서식 스타일 중복 합치기 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-951` | 이중 테두리 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-952` | 굵은 테두리 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-953` | 가는 테두리 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-954` | 점선 테두리 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-955` | 대각선 하향 테두리 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-956` | 대각선 상향 테두리 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-957` | RGB 선 색 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-958` | 테마 선 색 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-959` | 대각선 텍스트 회전 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-960` | 세로 텍스트 정렬 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-961` | 선택 영역 가운데 맞춤 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-962` | 양쪽 맞춤 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-963` | 분산 맞춤 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-964` | 텍스트 축소 맞춤 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-965` | 세로 분산 정렬 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-966` | 셀 읽기 방향 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-967` | 병합에 여러 값 경고 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-968` | 병합 셀 선택 범위 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-969` | 병합 셀 복사 정책 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-970` | 병합 셀 행열 삽입 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-971` | 음수 괄호 형식 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-972` | 음수 빨간색 형식 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-973` | 0 숨김 형식 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-974` | 텍스트 접두사 서식 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-975` | 소수 선택 자리 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-976` | 유효 숫자 표현 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-977` | 분수 분모 고정 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-978` | 조건부 숫자 형식 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-979` | 로캘 코드 날짜 형식 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-980` | 경과 시간 [h] 형식 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-981` | 백슬래시 리터럴 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-982` | 인용 문자열 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-983` | 별표 패딩 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-984` | 밑줄 공백 예약 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-985` | 숫자 위치 0 채움 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-986` | 숫자 위치 # 선택 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-987` | 숫자 위치 ? 정렬 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-988` | 천 단위 스케일 쉼표 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-989` | 퍼센트 다중 기호 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-990` | 서식 오류 거부 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-991` | 붙여넣기 연산 더하기 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-992` | 붙여넣기 연산 빼기 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-993` | 붙여넣기 연산 곱하기 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-994` | 붙여넣기 연산 나누기 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-995` | 값과 숫자 형식 붙여넣기 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-996` | 수식과 숫자 형식 붙여넣기 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-997` | 열 너비 붙여넣기 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-998` | 테두리 제외 붙여넣기 | P1 | `adapter` | `roundtrip-tested` | No |
| `XLSX-999` | 메모만 붙여넣기 | P1 | `adapter` | `roundtrip-tested` | No |
