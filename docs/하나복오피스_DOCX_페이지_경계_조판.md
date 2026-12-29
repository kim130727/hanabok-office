# DOCX 페이지 경계 조판 (DOCX-661~670)

리본 매핑의 G67은 자동 처리 항목이다. 기본 글자 폭과 줄바꿈은 고정 버전의 BetterOffice Rust·WASM 엔진이 계산한다. 새 명령이나 리본 버튼은 추가하지 않는다.

## 본문과 인쇄 사본

| 기능 | 처리 | 확인 기준 |
| --- | --- | --- |
| DOCX-661 긴 단어 | 엔진의 폭 기준 줄바꿈을 사용한다. | 좁은 지면에서 줄의 폭과 각 줄을 다시 합친 원문을 확인한다. |
| DOCX-662 긴 URL | 엔진이 주소를 나눈다. 인쇄 사본에서는 HTTP(S) 주소의 퍼센트 이스케이프 세 글자를 묶는다. | 링크 표시 문자열과 문서 관계 파일의 실제 주소를 보존한다. |
| DOCX-663~664 비분리 공백과 하이픈 | U+00A0과 U+2011, `w:noBreakHyphen`을 일반 공백이나 하이픈으로 치환하지 않는다. | 한 줄에 들어가는 묶음은 함께 다음 줄로 이동한다. |
| DOCX-665 소프트 하이픈 | `w:softHyphen`은 조건부 줄바꿈 위치로 사용한다. | 줄이 나뉜 위치와 저장·재열기 후 U+00AD를 확인한다. |
| DOCX-666 한글 조사 | 인쇄용 사본에서 자주 쓰는 조사로 끝나는 어절의 마지막 음절과 조사를 U+2060으로 묶는다. | 다음 줄에 조사만 남지 않도록 하고 원본에는 보정 문자를 넣지 않는다. |
| DOCX-667 인라인 그림 | 최소 줄높이 설정이 있으면 인쇄 사본에서 그림 높이에 상하 거리를 더한 값까지 올린다. | 자동 높이는 엔진에 맡기며 고정 줄높이와 부동 그림은 유지한다. |
| DOCX-668 표 다음 빈 문단 | 표 바로 다음에 끝나는 서식 없는 빈 문단은 인쇄 사본에서 앞뒤 간격을 없애고 1pt로 줄인다. | 문단 자체와 표는 보존한다. |
| DOCX-669 구역 끝 | 구역 나눔 속성이 있는 문단은 앞 구역에 속한다. SECTIONPAGES는 실제 쪽 번호를 기준으로 계산한다. | 연속 구역이 공유한 쪽은 각 구역에서 한 번씩 센다. 표시 번호가 다시 시작해도 실제 쪽을 구분한다. |
| DOCX-670 빈 마지막 쪽 | 직접 지정한 쪽 나눔, 구역 경계, 서식 있는 문단과 홀짝 맞춤용 빈 쪽을 유지한다. | 표시할 글자가 없다는 이유로 쪽을 제거하지 않는다. |

## 적용 범위와 검증

- **파일 → 인쇄·PDF**에서만 임시 본문에 보정 값을 넣는다. 편집기의 커서 위치와 저장할 DOCX 원문은 그대로 둔다. 한글 조사는 어절 끝의 패턴으로 판별하므로 동형 어미나 명사 일부가 같이 묶일 수 있다. 필드 코드와 링크 대상은 바꾸지 않는다.
- 문서 정보 필드에서 Rust 엔진의 전체 물리 쪽 정보를 먼저 사용한다. 페이지 정보가 불완전하거나 본문 문단 수가 맞지 않으면 기존 화면의 문단과 쪽 정보를 확인한다. 계산할 수 없는 구역은 필드 결과를 덮어쓰지 않는다.
- `tests/docx/page-flow.test.mjs`는 문자 보존, 인라인 크기 환산, 구역 중복과 잘못된 쪽 정보를 검사한다. `verification/docx/page-flow.spec.mjs`는 웹·데스크톱에서 본문 표시, 인쇄용 조판, PDF 장수와 DOCX 사본 재열기를 검사한다.
- 실제 Word의 글꼴 및 소프트 하이픈 모양, Windows 설치판과 실물 프린터 결과는 별도 확인이 필요하다.

참조한 Microsoft 문서는 [비분리 하이픈](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.wordprocessing.nobreakhyphen?view=openxml-3.0.1), [소프트 하이픈](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.wordprocessing.softhyphen?view=openxml-3.0.1), [인라인 개체](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.drawing.wordprocessing.inline?view=openxml-3.0.1), [구역 속성](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.wordprocessing.sectionproperties?view=openxml-3.0.1)이다.
