# 하나복오피스 v0.2.0 개발 현황

2026-12-30 기준 · `main` · 이전 버전 기록: [v0.1.0](./ver0.1.0.md) · [상세 개발 기록](./ver0.1.0_상세기록.md) · [호환성 보고서](../reports/compatibility-summary.md)

## 2027-01-02 · H-03 XLSX-751~760 완료 확인

[레거시 분포 호환 2](../docs/하나복오피스_XLSX_751-760_레거시_분포_호환_2_완료_검증.md)의 세 요구사항을 [postech 구현 커밋](https://github.com/kim130727/hanabok-office/commit/2d4a754578fb9477b74d2de66a6bd8c0fcc2a307)과 대조했다. 이 문서 정리에는 구현 코드와 계약의 `main` 반영이 포함되지 않는다.

- 한국어 Excel 16.0.20729에서 10개 함수의 인수·경계값·오류 등 2,590세트를 비교했다. WASM 원식은 FTEST 45건, GAMMADIST 9건, HYPGEOMDIST 114건, NEGBINOMDIST 24건에서 차이가 있었다. 원식을 보존하고 함수 모음에서 새로 넣는 수식에만 보정했다. 보정 수식은 저장 전후 모두 Excel 결과와 일치했다. 숫자 상대 허용 오차는 `1e-12`이며 오류 코드는 정확히 대조했다.
- [기존 검증 기록](https://github.com/kim130727/hanabok-office/blob/984b79979a28385e862710ab6ddcba54b7aa6d7b/version/ver0.2.0.md)에서 웹·데스크톱 화면 시험 각 38건 통과를 확인했다. H-01에서 다시 통과한 `tests/xlsx/compat-functions.test.mjs` 8건의 결과를 재사용했다.
- H-03에서 `postech`의 계약 10개(`roundtrip-tested`), XLSX-G76 명령 10개, 기준값 건수와 화면 증거 4개를 대조했다. Excel과 전체 시험은 재실행하지 않았다. 다른 Excel 빌드와 Windows 설치판은 미확인이다.

## 2027-01-02 · 문서 분류

[편집기 명세](../docs/README.md)와 [초기 통합 플랫폼 자료](../docs/archive/README.md)를 분리하고 [다음 개발 항목](../docs/하나복오피스_XLSX_751-760_레거시_분포_호환_2_완료_검증.md)에 XLSX-751~760을 정리했다. 문서 경로만 검증했으며 수식 구현과 Office 회귀 시험은 진행하지 않았다.

## 2027-01-02 · postech 구조화 테이블

- **완료** — [XLSX-1041~1050 구조화 테이블](../docs/하나복오피스_XLSX_구조화_테이블.md). 표 아래와 오른쪽의 빈 영역에 입력한 값을 저장 시 자동으로 포함한다. 중복 머리글을 차단하고 이름 변경과 삭제 시 구조화 참조를 갱신한다. COUNT·AVERAGE·MIN·MAX·사용자 수식을 총계 행에 설정하며 선택한 표의 필터만 제거한다.
- **저장과 재열기** — Windows Excel 16.0.20729에서 최초 저장본 및 BetterOffice XLSX 0.6.1로 편집한 재저장본의 표를 각각 10개씩 확인했다. 표 이름, 범위, 머리글과 열 개수, 집계 결과, 필터 및 총계 행 표시 상태가 모두 일치했다.
- **검증** — 관련 90건, 신규 10건을 포함한 전체 810건, 타입 검사, 패키지·웹·데스크톱 빌드와 npm pack --dry-run 통과. 기능 계약 1,428건, 리본 매핑 및 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 2,195/3,000개(73.2%)다.
- **화면** — 표 안팎의 탭 전환, 키보드 조작, 중복 이름 거부, 이름 변경, 총계 수식 교체, 필터 제거, 저장 시 행 확장, 재열기와 삭제 취소를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-structured-table.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-structured-table-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-structured-table.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-structured-table-narrow.png)
- **제한과 미확인** — 머리글 한 행이 있는 4,096셀 이내의 기존 표를 지원한다. 총계 행이나 계산 열이 있으면 아래로 확장할 수 없다. 작업창에서 적용하면 실행 취소 기록이 초기화된다. Windows 설치판과 다른 Excel 버전은 미검증이다. 500 kB 초과 청크 경고가 남았고, 패키지의 글꼴 경로 경고는 한글 글꼴 9개가 배포 목록에 포함된 것을 확인했다.
- **다음** — XLSX-1051~1060 테이블 디자인.

## 2027-01-02 · postech 날짜 및 재적용 필터

- **완료** — [XLSX-1031~1040 날짜 및 재적용 필터](../docs/하나복오피스_XLSX_날짜_및_재적용_필터.md). 오늘·어제·이번 주·지난 달·이번 분기·올해와 연·월·일 그룹을 선택한다. 여러 열의 조건을 함께 저장하고 다시 적용하거나 한 열만 해제한다. 복사할 때 숨긴 행과 열을 제외한다.
- **저장과 재열기** — Windows Excel 16.0.20729에서 최초 저장본과 WASM 재저장본의 10개 시트를 열고 필터를 재적용했다. 표시 행 대조 40회가 모두 일치했다. 숫자와 날짜 조건을 동시에 저장한 시트와 한 열만 해제한 시트에서 각 열의 필터 활성 상태도 대조했다. 별도 테스트에서 1904 날짜 체계, 연도와 윤년 경계, 수동 숨김 유지, 기존 고급 필터 10종의 복원을 확인했다.
- **검증** — 관련 80건, 신규 10건 포함 전체 800건, 타입 검사, 패키지·웹·데스크톱 빌드와 npm pack --dry-run 통과. 기능 계약 1,418건, 리본 매핑 및 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 2,185/3,000개(72.8%)다.
- **화면** — 키보드로 날짜 그룹을 선택하고 숫자 조건을 추가해 저장했다. 다시 열어 재적용한 뒤 숫자 조건만 해제하고 표시된 값 복사와 취소를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-date-filter.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-date-filter-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-date-filter.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-date-filter-narrow.png)
- **제한과 미확인** — 머리글 포함 최대 4,096셀과 숫자 날짜를 지원한다. 적용 시 실행 취소 기록이 초기화된다. 복사 결과는 모의 클립보드에서 검증했다. 실제 시스템 클립보드, Windows 설치판, 다른 Excel 버전은 미확인이다. 웹·데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-1041~1050 구조화 테이블.

## 2027-01-02 · postech 고급 필터 조건

- **완료** — [XLSX-1021~1030 고급 필터 조건](../docs/하나복오피스_XLSX_고급_필터_조건.md). 데이터 탭에서 빈 셀·비어 있지 않은 셀, 두 조건 AND·OR, 상위·하위 N개, 상위 백분율, 평균 초과, 셀 색과 아이콘을 선택한다. 적용한 조건과 숨긴 행을 함께 기록하고 해제할 때 기존 수동 숨김과 정렬 정보를 유지한다.
- **저장과 재열기** — Windows Excel 16.0.20729에서 최초 저장본과 WASM 재저장본의 10개 조건을 각각 열 때와 다시 적용할 때 확인했다. 셀 색을 다시 적용하면 채우기 없는 셀이 선택되던 문제를 단색 전경색 기록으로 해결했다. 필터 열과 종류가 일치했고 표시 행 집합은 40회 모두 일치했다.
- **검증** — 관련 70건, 신규 10건 포함 전체 790건, 타입 검사, 패키지·웹·데스크톱 빌드 및 npm pack --dry-run 통과. 기능 계약 1,408건, 리본 매핑 및 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 2,175/3,000개(72.5%)다.
- **화면** — 키보드 메뉴, 범위 밖 기준 열 차단, AND·상위 N개·셀 색 적용, 저장 후 재열기, 해제와 다른 시트의 조건 유지, 취소를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-filter-criteria.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-filter-criteria-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-filter-criteria.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-filter-criteria-narrow.png)
- **제한과 미확인** — 머리글 포함 최대 4,096셀, 한 번에 한 열을 지원한다. 같은 범위의 고급 필터는 새 조건으로 교체한다. 외부 조건을 임의로 지우지 않으며 적용하면 실행 취소 기록이 초기화된다. Windows 설치판과 다른 Excel 버전은 미검증이다. 웹과 데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-1031~1040 날짜 및 재적용 필터.

## 2027-01-02 · postech 정렬 상세

- **완료** — [XLSX-1011~1020 정렬 상세](../docs/하나복오피스_XLSX_정렬_상세.md). 데이터 탭에서 셀 색상·글자색·아이콘·사용자 지정 목록 또는 셀 값을 기준으로 정렬한다. 가로 방향, 대소문자 구분, 숫자 문자열 비교, 빈 셀과 오류값 순서를 지정한다. 숨긴 항목은 원래 위치에 두고 병합 영역과의 교차는 차단한다.
- **저장과 재열기** — Excel 16.0.20729에서 최초 파일과 WASM 재저장본의 항목 순서를 각각 45개씩 확인했다. 두 파일 모두 정렬 키 범위 9개와 숨김 위치 9개, 원래 병합이 유지됐다. 이동한 C2 수식은 E1을 1에서 5로 바꾸면 결과가 21에서 25로 바뀌었다.
- **검증** — 관련 60건, 신규 10건 포함 전체 780건, 타입 검사, 패키지·웹·데스크톱 빌드와 npm pack --dry-run 통과. 기능 계약 1,398건, 리본 매핑, 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 2,165/3,000개(72.2%)다.
- **화면** — 선택 범위와 키보드 메뉴, 잘못된 기준 셀 차단, 셀 색·숫자 문자열·가로 정렬 적용, 저장 및 재열기, 병합 거부와 취소를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-sort-details.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-sort-details-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-sort-details.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-sort-details-narrow.png)
- **제한과 미확인** — 머리글 포함 최대 4,096셀, 정렬 키 하나를 지원한다. 색은 직접 지정한 RGB와 테마 색, 아이콘은 키 범위와 일치하는 표준 규칙 하나를 지원한다. 적용하면 실행 취소 기록이 초기화된다. Windows 설치판과 다른 Excel 버전은 미검증이다. 웹과 데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-1021~1030 고급 필터 조건.

## 2027-01-02 · postech 자동 채우기 상세

- **완료** — [XLSX-1001~1010 자동 채우기](../docs/하나복오피스_XLSX_자동_채우기.md). 홈의 채우기 메뉴와 명령 검색에 값·서식 복사, 서식 제외, 사용자 목록, 요일·월·분기, 증가율, 근무일 및 중간값 보간을 연결했다. 원본과 끝 셀을 바꾸면 덮어쓸 범위와 셀 수가 표시된다.
- **저장과 재열기** — Excel 16.0.20729에서 처음 저장한 파일과 WASM 재저장본 각각 28개 셀을 확인했다. B2를 11에서 21로 바꾸면 C2의 수식 결과는 19에서 29로 갱신되고 H1:H3의 합계 331은 유지됐다. 빈 셀 생성으로 원본 위치가 바뀌는 역방향 영문 요일 복사를 수정했다.
- **검증** — 관련 50건, 신규 10건 포함 전체 770건, 타입 검사, 패키지·웹·데스크톱 빌드, npm pack --dry-run 통과. 기능 계약 1,388건과 리본 매핑, 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 2,155/3,000개(71.8%)다.
- **화면** — 키보드로 옵션 선택, 잘못된 범위 차단, 증가율·사용자 목록·보간·수식 적용, 취소와 저장·재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-auto-fill.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-auto-fill-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-auto-fill.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-auto-fill-narrow.png)
- **제한과 미확인** — 같은 행 또는 열에서 원본 포함 최대 4,096셀이다. 근무일은 토·일만 제외한다. 적용하면 실행 취소 기록이 초기화된다. Windows 설치판과 다른 Excel 버전은 미검증이다. 웹과 데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-1011~1020 정렬 상세.

## 2027-01-02 · postech 선택 붙여넣기

- **완료** — [XLSX-991~1000 선택 붙여넣기](../docs/하나복오피스_XLSX_선택_붙여넣기.md). 홈의 붙여넣기 옵션, 명령 검색, Ctrl+Alt+V로 사칙연산과 값·수식 및 숫자 형식, 열 너비, 테두리 제외, 메모, 유효성 검사를 선택한다. 적용 범위와 셀 수를 표시하고 대상 크기와 보호 상태를 검사한다.
- **저장과 재열기** — Excel 16.0.20729에서 처음 저장한 파일과 WASM으로 재저장한 파일 각각 17개 셀을 대조했다. C4를 10에서 15로 바꾸면 참조를 이동한 D4 수식 결과는 45에서 50으로 갱신되고 값으로 붙인 D3은 16을 유지했다. 대상 테두리, 메모 위치와 유효성 검사 참조도 확인했다.
- **검증** — 관련 135건, 신규 10건 포함 전체 760건과 타입 검사, 패키지·웹·데스크톱 빌드, npm pack --dry-run 통과. 복사 시점 수정 후 관련 테스트 40건과 타입 검사, 세 빌드 및 패키지 구성을 재검증했다. 기능 계약 1,378건, 리본 매핑과 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 2,145/3,000개(71.5%)다.
- **화면** — Shift+방향키 직후 Ctrl+C를 누르면 이전 선택이 복사되던 문제를 수정했다. 개발 화면 3회와 웹·데스크톱 빌드 각 2회에 걸쳐 복사 범위와 대상 선택, 잘못된 크기 차단, 항목 선택과 적용, 취소, 저장·재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-paste-special.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-paste-special-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-paste-special.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-paste-special-narrow.png)
- **제한과 미확인** — 현재 시트에서 원본·대상 각각 최대 4,096셀을 지원한다. 적용하면 실행 취소 기록이 초기화된다. 외부 서식과 스레드 댓글은 지원하지 않는다. Windows 설치판과 다른 Excel 버전은 미검증이다. 웹과 데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-1001~1010 자동 채우기 상세.

## 2027-01-02 · postech 서식 문자열

- **완료** — [XLSX-981~990 서식 문자열 편집](../docs/하나복오피스_XLSX_서식_문자열.md). 숫자 형식 세부에서 최대 네 구역을 직접 입력하고 양수·음수·0·텍스트 예시를 확인한다. 백슬래시와 따옴표, 별표와 밑줄, 0·#·? 자리, 스케일 쉼표와 퍼센트 기호를 처리하고 잘못된 코드는 적용 전에 차단한다.
- **저장과 재열기** — Excel 16.0.20729에서 두 파일의 셀을 각각 15개씩 대조했다. 한 구역에 배율 기호를 두 번 쓴 시험 파일은 열리지 않아 중복 배율을 차단하고 별도 퍼센트 문자를 인용하거나 이스케이프해 표시한다. WASM으로 입력을 바꾼 뒤 수식은 유지되고 결과가 000020에서 000030으로 갱신됐다.
- **검증** — 관련 125건, 신규 10건 포함 전체 750건과 타입 검사, 패키지·웹·데스크톱 빌드, npm pack --dry-run 통과. 기능 계약 1,368건, 리본 매핑과 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 2,135/3,000개(71.2%)다.
- **화면** — 키보드로 편집 창 열기, 코드 오류 안내와 적용 차단, 예제와 직접 입력, 초기화·취소, 저장·재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-format-string.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-format-string-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-format-string.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-format-string-narrow.png)
- **제한과 미확인** — 최대 4,096셀을 지원하며 적용하면 실행 취소 기록이 초기화된다. 미리보기의 채우기와 공백 폭은 근사치다. 날짜·분수·지수·조건은 기존 숫자 형식 선택을 사용한다. Windows 설치판과 다른 Excel 버전은 미검증이다. 웹과 데스크톱 빌드에 500 kB 초과 청크 경고가 남았다. 경로 경고가 발생한 글꼴 9개는 배포 파일에 포함됐다.
- **다음** — XLSX-991~1000 선택 붙여넣기.

## 2027-01-01 · postech 숫자 형식 세부

- **완료** — [XLSX-971~980 숫자 형식 세부](../docs/하나복오피스_XLSX_숫자_형식_세부.md). 홈 숫자 형식 메뉴와 명령 검색에 음수 괄호·빨간색, 0 숨김, 텍스트 접두사, 소수·유효 숫자, 고정 분모, 조건부 숫자, 로캘 날짜, 경과 시간을 연결했다.
- **저장과 재열기** — Excel 16.0.20729에서 두 저장본의 셀을 각 15개씩 대조했다. 1.5의 분수와 경과 시간, 세 언어의 날짜, 색상 조건 코드와 원래 값이 유지됐다. WASM에서 B1을 바꾼 뒤 B2의 수식은 유지되고 결과는 20에서 30으로 갱신됐다.
- **검증** — 관련 115건, 신규 10건 포함 전체 740건과 타입 검사, 패키지·웹·데스크톱 빌드, npm pack --dry-run 통과. 기능 계약 1,358건, 리본 매핑과 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 2,125/3,000개(70.8%)다.
- **화면** — 키보드 메뉴 열기, 잘못된 접두사 거부, 표시 예시, 적용·초기화·취소, 저장과 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-number-format.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-number-format-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-number-format.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-number-format-narrow.png)
- **제한과 미확인** — 최대 4,096셀을 지원하며 적용하면 실행 취소 기록이 초기화된다. 색상은 형식 코드로 확인했고 편집 화면의 세부 표현은 Excel과 다를 수 있다. Windows 설치판과 다른 Excel 버전은 미검증이다. 웹과 데스크톱 빌드에 500 kB 초과 청크 경고가 남았다. 패키지 빌드에서 경로 경고가 발생한 글꼴 9개는 배포 파일 목록에 포함됐다.
- **다음** — XLSX-981~990 서식 문자열.

## 2027-01-01 · postech 정렬과 병합

- **완료** — [XLSX-961~970 맞춤과 병합](../docs/하나복오피스_XLSX_정렬과_병합.md). 선택 영역 가운데, 양쪽·분산·축소 맞춤과 읽기 방향을 추가했다. 왼쪽 위 이외의 값이나 수식을 잃을 수 있는 병합을 막고 전체 선택, 빈 영역 복사, 빈 행·열 삽입을 지원한다.
- **저장과 재열기** — Excel 16.0.20729에서 두 파일의 셀을 각 14개씩 대조했다. 6행과 H열 삽입 뒤 G5:I7, L5:M7 병합과 수식 참조 이동을 확인했다. WASM에서 입력을 수정한 뒤 합계가 30에서 35로 갱신됐다.
- **검증** — 관련 105건, 신규 10건 포함 전체 730건과 타입 검사, 패키지·웹·데스크톱 빌드, npm pack --dry-run 통과. 기능 계약 1,348건, 리본 매핑과 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 2,115/3,000개(70.5%)다.
- **화면** — 키보드 선택, 병합 경고, 맞춤 적용, 전체 선택, 복사와 행 삽입, 초기화·취소, 내려받기와 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-alignment.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-alignment-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-alignment.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-alignment-narrow.png)
- **제한과 미확인** — 최대 4,096셀을 선택하며 대화상자에서 수식이 없는 병합 하나를 같은 시트의 빈 영역으로 복사한다. 적용 시 실행 취소 기록이 초기화된다. Windows 설치판과 다른 Excel 버전은 미검증이다. 웹과 데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-971~980 숫자 형식 세부.

## 2027-01-01 · postech 테두리 상세와 텍스트 방향

- **완료** — [XLSX-951~960 테두리 상세](../docs/하나복오피스_XLSX_테두리_상세.md). 홈 테두리 메뉴와 명령 검색에서 네 면과 양쪽 대각선, 이중·굵은·가는·점선, RGB·테마 색을 지정한다. 문자 회전, 세로 쓰기와 세로 위치를 따로 설정한다.
- **저장과 재열기** — Excel 16.0.20729에서 두 파일의 셀을 각 5개씩 대조했다. 방향별 선과 색, -45도와 세로 쓰기, 줄 바꿈과 이웃 셀 및 다른 시트의 원래 방향을 확인했다. WASM에서 입력을 바꾼 뒤 합계가 30에서 35로 갱신됐다.
- **검증** — 관련 87건, 신규 10건 포함 전체 720건과 타입 검사, 패키지·웹·데스크톱 빌드, npm pack --dry-run 통과. 기능 계약 1,338건, 리본 매핑과 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 2,105/3,000개(70.2%)다.
- **화면** — 키보드로 테두리 메뉴 열기, 선택과 적용, 초기화·취소, 내려받기와 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-borders.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-borders-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-borders.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-borders-narrow.png)
- **제한과 미확인** — 기존 스타일 표가 있는 파일에서 최대 4,096셀을 지원한다. 두 대각선은 선 종류와 색을 공유한다. 적용 시 실행 취소 기록이 초기화되며 편집 화면과 Excel의 세부 표현은 다를 수 있다. Windows 설치판과 다른 Excel 버전은 미검증이다. 웹과 데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-961~970 정렬과 병합.

## 2027-01-01 · postech 셀 스타일 속성

- **완료** — [XLSX-941~950 셀 스타일과 중복 서식 관리](../docs/하나복오피스_XLSX_셀_스타일.md). 홈 리본과 명령 검색에 셀 스타일을 연결했다. 테마 글꼴, 자동 글꼴 색, 위·아래첨자, 회계 밑줄과 테마 채우기·색조를 지원한다. 윤곽과 그림자는 자동으로 보존하고, 사용자가 선택하면 통합 문서의 동일한 셀 서식 레코드를 합친다.
- **저장과 재열기** — Excel 16.0.20729에서 두 파일의 셀 10개를 대조했다. 제목과 본문 글꼴, 자동 색, 첨자, 회계 밑줄, 40%와 -25% 색조, 기존 윤곽과 그림자 및 다른 시트의 공유 서식이 유지됐다. WASM에서 값을 바꾼 뒤 합계가 30에서 35로 갱신됐다.
- **검증** — 신규 10건 포함 전체 710건과 관련 테스트 77건, 타입 검사, 패키지·웹·데스크톱 빌드, npm pack --dry-run 통과. 기능 계약 1,328건, 리본 매핑과 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 2,095/3,000개(69.8%)다.
- **화면** — 키보드로 스타일을 선택하고 적용한 뒤 초기화·취소, 저장과 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-cell-style.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-cell-style-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-cell-style.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-cell-style-narrow.png)
- **제한과 미확인** — 기존 스타일 표가 있는 파일에서 한 번에 최대 4,096셀을 지원한다. 적용 시 실행 취소 기록이 초기화된다. 중복 합치기는 XML이 같은 cellXfs 레코드에 한정하며 세부 효과의 화면 표현은 Excel과 다를 수 있다. Windows 설치판과 다른 Excel 버전은 미검증이다. 웹과 데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-951~960 테두리 상세.

## 2027-01-01 · postech 수식 UI

- **완료** — [XLSX-931~940 수식 편집과 오류 추적](../docs/하나복오피스_XLSX_수식_편집.md). 기존 수식줄을 펼쳐 여러 줄로 입력하고 괄호 짝, 함수 도움말과 인수 위치를 확인할 수 있다. F4 참조 전환, 다른 시트와 범위 지정, 수식 원문과 셀 표시값 복사, 오류 셀 이동 및 인수 구분자 전환을 지원한다.
- **저장과 재열기** — Excel 16.0.20729에서 두 파일의 계산 결과와 오류 14개를 대조했다. 줄바꿈, 절대 참조, 인용한 시트 이름과 쉼표 구분자가 유지됐다. Sales 2의 B2를 9에서 19로 수정하면 Data의 B1 합계가 46에서 56으로 갱신됐다.
- **검증** — 신규 10건 포함 전체 700건과 관련 테스트 67건, 타입 검사, 패키지·웹·데스크톱 빌드와 npm pack --dry-run 통과. 기능 계약 1,318건과 리본 매핑, 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 2,085/3,000개(69.5%)다.
- **화면** — 수식줄에서 선택한 주소 유지, 키보드로 인수 전환, 클립보드 복사, 오류 셀 이동과 편집 취소, 저장·재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-formula-editor.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-formula-editor-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-formula-editor.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-formula-editor-narrow.png)
- **제한과 미확인** — 결과 복사는 현재 셀의 기존 표시값을 사용한다. 오류 추적은 표시된 시트의 A1 직접 참조를 단계당 최대 64셀, 16단계까지 확인한다. 다른 시트의 범위는 시트를 고른 뒤 주소로 지정한다. Windows 설치판과 다른 Excel 버전은 미검증이다. 웹과 데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-941~950 스타일 속성.

## 2027-01-01 · postech 동적 배열 메타데이터

- **완료** — [XLSX-921~930 동적 배열 편집과 보존](../docs/하나복오피스_XLSX_동적_배열.md). 기존 수식줄에서 SEQUENCE 배열을 생성하고 크기를 조절하거나 삭제할 수 있다. 스필 결과 셀과 레거시 배열의 직접 수정을 거부하고 병합 셀, 표, 워크시트 경계와 주변 값 충돌을 안내한다.
- **저장과 재열기** — Excel 16.0.20729에서 축소·확대·삭제·재생성한 파일 4개의 값 36개와 SUM(B1#), @A1:A3 수식을 대조했다. 합계는 22 → 52 → #REF! → 18로 바뀌고 교차 결과 8과 레거시 배열 10, 16은 유지됐다.
- **검증** — 신규 10건 포함 전체 690건 및 관련 테스트 57건, 타입 검사, 패키지·웹·데스크톱 빌드, npm pack --dry-run 통과. 기능 계약 1,308건, 리본 매핑과 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 2,075/3,000개(69.2%)다.
- **화면** — 수식줄 키보드 입력, 충돌 안내, 앵커 확대, 스필 참조 입력과 저장 후 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-spill.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-spill-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-spill.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-spill-narrow.png)
- **제한과 미확인** — SEQUENCE는 행·열이 정수인 최대 4,096셀을 지원한다. 앵커 적용 시 실행 취소 기록이 초기화된다. 스필 합계와 암시적 교차는 같은 시트의 단순 참조에 한정한다. 복합 메타데이터, Windows 설치판 및 다른 Excel 버전은 미검증이다. 웹과 데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-931~940 수식 UI.

## 2027-01-01 · postech 수식 성능

- **완료** — [XLSX-911~920 수식 성능과 계산 중지](../docs/하나복오피스_XLSX_수식_성능.md). 계산 옵션에서 실행한 작업의 단계와 시트 처리 건수를 표시한다. Esc나 계산 중지로 원본을 유지하고, 계산 전용 Worker 장애는 새 Worker에서 한 번 재시도한다. 고정 SEQUENCE 배열의 자식 셀까지 캐시를 갱신한다.
- **계산 검증** — 입력 2만 행, 5만 셀 범위, 32개 시트에서 SUM·COUNTIF와 이동한 수식의 참조, 배열 결과를 확인했다. 전체 캐시 재생성과 압축은 한 차례 측정에서 1,061.57ms가 걸렸다. Excel 16.0.20729에서 편집 전후 16개 값이 일치했다. 별도 테스트로 오류 전파와 복구, 무관한 편집, 고정 시각·난수 시드의 재현을 확인했다.
- **검증** — 신규 10건 포함 전체 680건과 관련 검사 42건, 타입 검사, 패키지·웹·데스크톱 빌드, npm pack --dry-run 통과. 기능 계약 1,298건과 리본 매핑, 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 2,065/3,000개(68.8%)다.
- **화면** — 키보드 및 버튼으로 중단한 뒤 선택과 설정 유지, 장애 주입 후 재시도와 저장·재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-formula-performance.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-formula-performance-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-formula-performance.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-formula-performance-narrow.png)
- **제한과 미확인** — 고정 배열은 범위당 4,096셀까지 지원한다. 자동 계산 중지는 지원하지 않는다. 데스크톱 웹 빌드로 검사했으며 Windows 설치판과 다른 Excel 버전은 미검증이다. 웹과 데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-921~930 동적 배열 메타데이터.

## 2027-01-01 · postech 재계산 정책

- **완료** — [XLSX-901~910 재계산 정책](../docs/하나복오피스_XLSX_재계산_정책.md)을 수식 탭과 명령 검색의 계산 옵션에 연결했다. 자동·데이터 표 제외 자동 모드, 현재 시트만 계산, 캐시 초기화 후 전체 계산, 직접 순환 참조 반복 계산을 지원한다.
- **저장과 재열기** — 한국어 Excel 16.0.20729에서 두 파일 각각 13개 셀과 계산 설정을 대조했다. 입력 10을 20으로 바꾸자 128단계의 마지막 값이 138에서 148로, 다른 시트의 합계가 219에서 309로 갱신됐다. 이름 변경과 삭제, 계산 분기, 10과 20으로의 수렴을 확인했다.
- **검증** — 신규 10건 포함 전체 670건, 관련 테스트 32건, 타입 검사, 패키지·웹·데스크톱 빌드, npm pack --dry-run 통과. 기능 계약 1,288건, 리본 매핑 검사와 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 2,055/3,000개(68.5%)다.
- **화면** — 키보드로 대화상자 열기·취소, 입력 범위 경고, 수렴 실패 후 수정, 현재 시트 계산과 재저장을 확인했다. [웹 계산 옵션](../verification/ribbon-snapshots/demo/xlsx-recalculation.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-recalculation-narrow.png) · [데스크톱 계산 옵션](../verification/ribbon-snapshots/desktop/xlsx-recalculation.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-recalculation-narrow.png)
- **제한과 미확인** — 계산 적용 시 실행 취소 이력이 초기화된다. 가상 분석 데이터 표는 합성 XML에서 보존을 확인했고 새 값은 생성하지 않는다. 반복은 직접 자기 참조 숫자 산술식 32셀·수식당 512자·최대 200회다. 간접 순환·공유 수식·배열 수식 재계산, 다른 Excel 버전과 Windows 설치판은 미검증이다. 웹과 데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-911~920 수식 성능.

## 2027-01-01 · postech 계산 오류 경계

- **완료** — [XLSX-891~900 계산 오류 경계](../docs/하나복오피스_XLSX_계산_오류_경계.md)에서 빈 셀과 빈 문자열, 숫자 텍스트, 논리 연산, 배열의 크기 불일치, 오류 전파와 조건 분기를 검증했다. 단순 거듭제곱과 천 단위 숫자 문자열의 계산을 보정하고 입력 한계를 넘는 수치의 위치를 안내한다.
- **저장과 재열기** — 한국어 Excel 16.0.20729에서 저장본과 재저장본 각각 25개 수식의 원문과 결과가 일치했다. 분모를 0에서 4로 바꾸면 12를 나눈 값과 종속 셀이 #DIV/0!에서 3과 4로 복구됐다. 10의 308제곱과 309제곱은 각각 1E+308과 #NUM!으로 구분했다.
- **검증** — 신규 14건 포함 전체 660건, 관련 테스트 44건, 타입 검사, 패키지·웹·데스크톱 빌드, npm pack --dry-run 통과. 기능 계약 1,278건, 리본 매핑 검사와 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 2,045/3,000개(68.2%)다.
- **화면** — 수식줄에서 원문과 입력 오류 위치를 확인하고 재저장한 파일에서 종속 수식의 오류 복구를 확인했다. [웹 수식](../verification/ribbon-snapshots/demo/xlsx-calculation-edges.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-calculation-edges-narrow.png) · [웹 복구](../verification/ribbon-snapshots/demo/xlsx-calculation-edges-recovered.png) · [데스크톱 수식](../verification/ribbon-snapshots/desktop/xlsx-calculation-edges.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-calculation-edges-narrow.png) · [데스크톱 복구](../verification/ribbon-snapshots/desktop/xlsx-calculation-edges-recovered.png)
- **제한과 미확인** — 보정은 단순 산술식과 POWER 및 IF·IFERROR의 직접 인수에 적용한다. 편집 중 내부 계산식이 보이며 수식줄에 초점을 두면 원문을 별도로 표시한다. 임의 중첩 수식과 다른 Excel 버전, Windows 설치판은 미검증이다. 웹과 데스크톱에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-901~910 재계산 정책.

## 2027-01-01 · postech 참조 이동

- **완료** — [XLSX-881~890 참조 이동](../docs/하나복오피스_XLSX_참조_이동.md)에서 상대·절대·혼합 참조 복제, 시트 이름 변경·삭제, 행 삽입과 열 삭제에 따른 범위 변화를 검증했다. 행·열 복제 시 교집합 원문을 새 좌표로 복원한다. 경계를 넘는 참조는 #REF!로 바꾸고, 실제 저장 셀이 밀려나는 변경은 거부한다.
- **저장과 재열기** — 한국어 Excel 16.0.20729에서 저장본과 재저장본 각각 17개 수식과 결과가 일치했다. Grid의 범위가 A1:C3에서 A1:C4, A1:B4로 바뀌며 합계가 45에서 30으로 줄었다. 다른 시트의 합계도 일치했다.
- **검증** — 신규 10건 포함 전체 646건, 관련 테스트 42건, 타입 검사, 패키지·웹·데스크톱 빌드, npm pack --dry-run 통과. 기능 계약 1,268건, 리본 매핑 검사와 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 2,035/3,000개(67.8%)다.
- **화면** — 수식줄에서 복제한 셀의 참조를 확인하고 두 번 저장한 파일의 수식과 값을 대조했다. [웹 참조](../verification/ribbon-snapshots/demo/xlsx-reference-move.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-reference-move-narrow.png) · [데스크톱 참조](../verification/ribbon-snapshots/desktop/xlsx-reference-move.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-reference-move-narrow.png)
- **제한과 미확인** — 기존 구조 편집의 외부 연결·공유 수식·정의 이름 제한을 유지한다. Excel 검증은 생성 파일의 전체 재계산과 결과 대조에 한정했다. 다른 Excel 버전과 Windows 설치판은 미검증이다. 웹과 데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-891~900 계산 오류 경계.

## 2027-01-01 · postech 수식 문법 상세

- **완료** — [XLSX-871~880 수식 문법 상세](../docs/하나복오피스_XLSX_수식_문법_상세.md)의 단항 부호, 거듭제곱, 백분율, 참조 연산, 인용과 배열 상수를 수식줄에 연결했다. 잘못된 입력은 확정을 보류하고 문제 위치를 선택한다. 현재 시트의 A1 교집합은 WASM에서 계산할 수 있게 변환하고 저장할 때 원문을 복원한다.
- **저장과 재열기** — 한국어 Excel 16.0.20729에서 두 파일 각각 수식과 결과 13건이 일치했다. A1을 2에서 5로 바꿨을 때 교집합의 합은 5에서 8, 합집합의 합은 12에서 15로 바뀌고 빈 교집합은 #NULL!을 유지했다.
- **검증** — 신규 15건 포함 전체 636건과 타입 검사, 패키지·웹·데스크톱 빌드, npm pack --dry-run 통과. 기능 계약 1,258건, 리본 매핑 검사 및 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 2,025/3,000개(67.5%)다.
- **화면** — 웹과 데스크톱 빌드에서 잘못된 입력 10개의 오류 위치와 키보드 선택, 취소, 수식 조회, 저장과 재저장을 확인했다. [웹 오류 선택](../verification/ribbon-snapshots/demo/xlsx-formula-syntax.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-formula-syntax-narrow.png) · [웹 교집합](../verification/ribbon-snapshots/demo/xlsx-formula-syntax-intersection.png) · [데스크톱 오류 선택](../verification/ribbon-snapshots/desktop/xlsx-formula-syntax.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-formula-syntax-narrow.png) · [데스크톱 교집합](../verification/ribbon-snapshots/desktop/xlsx-formula-syntax-intersection.png)
- **제한과 미확인** — 교집합은 현재 시트의 230자 이내 일반 A1 수식에 적용한다. 편집 중 수식줄에 내부 계산식이 보이고 초점을 두면 원문을 별도로 표시한다. 시트 간·구조화 참조의 교집합과 참조 이동 후 복원, 다른 Excel 버전, Windows 설치판은 미검증이다. 웹과 데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-881~890 참조 이동.

## 2027-01-01 · postech 정의 이름

- **완료** — [XLSX-861~870 정의 이름 관리](../docs/하나복오피스_XLSX_정의_이름_관리.md)를 구현했다. 수식 탭에서 통합 문서·시트별 이름을 만들고 참조 범위와 수식을 편집하거나 이름을 삭제한다. 현재 시트의 우선 정의와 참조 오류를 표시하고 숨김 이름, 설명, 외부 참조를 보존한다.
- **저장과 재열기** — 한국어 Excel 16.0.20729에서 저장본과 재저장본 각각 3개 시트의 15개 셀과 이름 6개를 대조했다. 같은 이름을 쓴 수식이 시트별로 20·40·60이었고, Sales!A1 변경 후 24·40·60으로 갱신됐다. 합계는 15에서 17, 수식 이름을 사용한 값은 31에서 33으로 바뀌었다. 삭제한 이름의 수식은 #NAME?를 반환했다.
- **검증** — 신규 8건 포함 전체 테스트 621건, 타입 검사, 웹·데스크톱·패키지 빌드, npm pack --dry-run, 기능 계약 1,248건, UI 매핑 검사와 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 2,015/3,000개(67.2%)다.
- **화면** — 웹과 데스크톱 빌드에서 검색과 키보드 초점, 360px 경고, 이름 추가·수정·삭제, 다운로드와 재저장을 확인했다. [웹 목록](../verification/ribbon-snapshots/demo/xlsx-defined-names.png) · [웹 참조 편집](../verification/ribbon-snapshots/demo/xlsx-defined-names-edit.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-defined-names-narrow.png) · [데스크톱 목록](../verification/ribbon-snapshots/desktop/xlsx-defined-names.png) · [데스크톱 참조 편집](../verification/ribbon-snapshots/desktop/xlsx-defined-names-edit.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-defined-names-narrow.png)
- **제한과 미확인** — 숨김·외부·시스템·구조화 참조는 읽기 전용이고 기존 이름의 식별자와 적용 범위는 고정이다. 편집기를 다시 열어 실행 취소 기록이 초기화된다. 외부 연결은 합성 XML과 관계 보존만 확인했고 원본을 열거나 갱신하지 않았다. Windows 설치판과 다른 Excel 버전은 미검증이다. 웹과 데스크톱에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-871~880 수식 문법 상세.

## 2027-01-01 · postech 워크북 시트 편집

- **완료** — [XLSX-851~860 시트 탭과 그룹 편집](../docs/하나복오피스_XLSX_시트_탭과_그룹_편집.md)을 구현했다. Ctrl·Shift 다중 선택, 공통 범위 입력과 그룹 해제, 탭 우클릭과 키보드 메뉴, 이름 검사와 복제 이름 충돌 처리, 마지막 가시 시트 삭제 차단을 지원한다. 일반 숨김과 매우 숨김을 구분해 보존한다.
- **저장과 재열기** — 한국어 Excel 16.0.20729에서 그룹 저장본의 North·South 선택과 North 활성 상태를 확인했다. 이름 변경·복제 후 저장본과 재저장본 각각 7개 시트의 순서, 가시성, 활성 탭, 값, 참조와 서식을 대조했다. North (3)이 활성 탭으로 유지됐고 North!B2만 8에서 14로 바꾸자 West!D2는 16에서 22로 갱신됐다.
- **검증** — 신규 9건 포함 전체 테스트 613건, 타입 검사, 웹·데스크톱·패키지 빌드, npm pack --dry-run, 기능 계약 1,238건, UI 매핑 검사와 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 2,005/3,000개(66.8%)다.
- **화면** — 웹과 데스크톱 빌드에서 그룹 저장과 재열기, 키보드 선택과 탭 메뉴, 360px 이름 검증, 복제와 마지막 가시 시트 삭제 거부를 확인했다. [웹 메뉴](../verification/ribbon-snapshots/demo/xlsx-sheet-tabs-menu.png) · [웹 그룹 편집](../verification/ribbon-snapshots/demo/xlsx-sheet-tabs.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-sheet-tabs-narrow.png) · [데스크톱 메뉴](../verification/ribbon-snapshots/desktop/xlsx-sheet-tabs-menu.png) · [데스크톱 그룹 편집](../verification/ribbon-snapshots/desktop/xlsx-sheet-tabs.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-sheet-tabs-narrow.png)
- **제한과 미확인** — 일반 입력은 현재 시트에만 적용한다. 그룹 편집은 전체 4,096셀까지, 수식은 시트별 한 셀까지 지원한다. 시트 구조 변경 시 편집기를 다시 열어 그룹과 실행 취소 기록이 초기화된다. 별도 관계 파트가 있는 시트 등의 복제는 차단한다. Windows 설치판과 다른 Excel 버전은 미검증이다. 웹과 데스크톱에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-861~870 정의 이름.

## 2027-01-01 · postech 셀 삽입 삭제

- **완료** — [XLSX-841~850 셀 삽입과 삭제](../docs/하나복오피스_XLSX_셀_삽입과_삭제.md)를 구현했다. 홈 탭의 셀 그룹에서 선택 영역을 오른쪽·아래로 밀거나 왼쪽·위로 당기고, 행·열을 복제하거나 보이는 항목만 복사할 수 있다. Shift를 누른 채 머리글을 끌어 이동하고 위치를 확인한다.
- **저장과 재열기** — 다른 시트의 A1 참조를 포함한 수식을 갱신하고 별도 WASM 핸들에서 재계산한다. 한국어 Excel 16.0.20729에서 합성 문서의 저장본과 재저장본 각각 12개 셀과 다른 시트의 참조, 숫자 서식, 숨김과 행 높이를 대조했다. A1을 11에서 111로 바꾸면 합계는 197에서 297로, H1은 34에서 134로 갱신됐다. Check!A1은 23으로 유지됐다.
- **검증** — 신규 8건 포함 전체 테스트 604건, 타입 검사, 웹·데스크톱·패키지 빌드, npm pack --dry-run, 기능 계약 1,228건, UI 매핑 검사와 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,995/3,000개(66.5%)다.
- **화면** — 웹과 데스크톱 빌드에서 메뉴 키보드 조작, 범위 선택, 오류와 취소, 머리글 드래그, 360px 폭, 다운로드와 재저장을 확인했다. [웹 메뉴](../verification/ribbon-snapshots/demo/xlsx-shifts-menu.png) · [웹 보이는 행만 복사](../verification/ribbon-snapshots/demo/xlsx-shifts.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-shifts-narrow.png) · [데스크톱 메뉴](../verification/ribbon-snapshots/desktop/xlsx-shifts-menu.png) · [데스크톱 보이는 행만 복사](../verification/ribbon-snapshots/desktop/xlsx-shifts.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-shifts-narrow.png)
- **제한과 미확인** — 적용하면 편집기를 다시 열어 실행 취소 이력과 선택 위치가 초기화될 수 있다. 행·열 복제와 이동은 최대 4,096개, 시트의 입력·출력은 각각 10만 셀까지다. 병합·표·보호·특수 참조와 분리되는 수식 범위 등은 변경을 거부한다. Windows 설치판과 다른 Excel 버전은 미검증이다. 웹과 데스크톱에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-851~860 워크북 시트 편집.

## 2027-01-01 · postech 행열 크기와 숨김

- **완료** — [XLSX-831~840 행열 크기와 숨김](../docs/하나복오피스_XLSX_행열_크기와_숨김.md)을 구현했다. 홈 탭의 크기 메뉴에서 숨김 해제, 여러 행의 높이와 열의 너비, 시트 기본 크기와 마지막 행·열 이동을 지원한다. 머리글 드래그는 기존 WASM 편집기의 안내선과 크기 변경 동작을 사용한다.
- **저장과 재열기** — 한국어 Excel 16.0.20729에서 합성 문서의 첫 저장본과 재저장본 각각 9개 위치를 대조했다. 3~4행과 C~D열을 표시하고 양옆의 숨김과 숫자 서식을 보존했다. 3~4행은 30pt, C~D열은 해당 환경에서 120pt였다. A1 변경 후 SUM 결과가 28에서 38로 갱신됐다.
- **검증** — 신규 6건 포함 전체 테스트 596건, 타입 검사, 웹·데스크톱·패키지 빌드, npm pack --dry-run, 기능 계약 1,218건, UI 매핑 검사와 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,985/3,000개(66.2%)다.
- **화면** — 웹과 데스크톱 빌드에서 키보드 메뉴와 범위 선택, 슬라이더, 360px 폭, 머리글 드래그, XFD1048576 이동, 다운로드와 재저장을 확인했다. [웹 메뉴](../verification/ribbon-snapshots/demo/xlsx-dimensions-menu.png) · [웹 행 높이](../verification/ribbon-snapshots/demo/xlsx-dimensions.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-dimensions-narrow.png) · [데스크톱 메뉴](../verification/ribbon-snapshots/desktop/xlsx-dimensions-menu.png) · [데스크톱 행 높이](../verification/ribbon-snapshots/desktop/xlsx-dimensions.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-dimensions-narrow.png)
- **제한과 미확인** — 행 범위는 한 번에 4,096개까지다. 리본에서 크기나 숨김을 적용하면 편집기를 다시 열어 실행 취소 이력과 선택 위치가 초기화될 수 있다. 열 너비의 저장 단위와 Excel 표시 값에는 차이가 있을 수 있다. Windows 설치판과 다른 Excel 버전은 미검증이다. 웹과 데스크톱에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-841~850 셀 삽입 삭제.

## 2027-01-01 · postech 셀 입력 상세

- **완료** — [XLSX-821~830 셀 입력과 범위 편집](../docs/하나복오피스_XLSX_셀_입력과_범위_편집.md)을 구현했다. Alt+Enter로 줄바꿈을 입력하고 Ctrl+Enter로 범위 편집창을 연다. 같은 값 입력, 행·열 전체의 내용 지우기, 선택 셀의 서식·메모·링크 지우기를 지원한다. 불연속 범위는 거부한다.
- **저장과 재열기** — 한국어 Excel 16.0.20729에서 최초 저장본과 재저장본 각각 18개 셀의 값, 수식과 서식, 줄 바꿈, 메모와 링크를 확인했다. 참조 주소는 유지한 채 SUM 결과는 24에서 48로, D4+F5는 40에서 0으로 갱신됐다.
- **검증** — 신규 테스트 6건, 전체 테스트 590건, 타입 검사, 웹·데스크톱·패키지 빌드, npm pack --dry-run, 기능 계약 1,208건, UI 매핑 검사와 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,975/3,000개(65.8%)다.
- **화면** — 웹과 데스크톱 빌드에서 키보드 선택과 커서 이동, 범위 검증 및 취소, 360px 폭, 편집본 다운로드와 재열기를 확인했다. [웹 범위 편집](../verification/ribbon-snapshots/demo/xlsx-range.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-range-narrow.png) · [데스크톱 범위 편집](../verification/ribbon-snapshots/desktop/xlsx-range.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-range-narrow.png)
- **제한과 미확인** — 입력·서식 변경은 4,096셀까지, 행과 열 내용 삭제는 값 또는 수식이 있는 4,096셀까지 한 번에 처리한다. 메모·링크 삭제 시 편집기를 다시 열어 실행 취소 기록이 초기화된다. 스레드 댓글 삭제와 여러 셀에 수식 채우기는 제외했다. Windows 설치판과 다른 Excel 버전은 미검증이다. 웹과 데스크톱에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-831~840 행열 크기와 숨김.

## 2027-01-01 · postech 날짜 일련번호

- **완료** — [XLSX-811~820 날짜 체계와 누적 시간](../docs/하나복오피스_XLSX_날짜_체계와_누적_시간.md)을 구현했다. 파일 → 환경에서 1900년과 1904년을 선택한다. 통합 문서의 숫자는 유지한다. 기준 변경 시 편집기를 다시 열어 실행 취소 기록이 초기화된다. 단일 날짜 복사와 누적·음수 시간, 시간대 없는 ISO 입력을 지원한다.
- **계산과 저장** — 한국어 Excel 16.0.20729에서 체계별 최초 저장본과 재저장본 4개를 확인했다. 파일별 31개 셀의 일련번호와 표시값을 검증했다. 1900년의 일련번호 60과 양쪽 체계의 마지막 날짜, 일광 절약 시간 전환 시각을 포함한다.
- **검증** — 날짜 테스트 7건, 전체 테스트 584건, 타입 검사, 패키지·웹·데스크톱 빌드, npm pack --dry-run, 기능 계약 1,198건, UI 매핑과 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,965/3,000개(65.5%)다.
- **화면** — 웹과 데스크톱 빌드에서 날짜 셀 선택, Ctrl+C와 Ctrl+V, 설정 방향키와 Esc, 360px 폭, 편집본 저장과 재열기를 확인했다. [웹 설정](../verification/ribbon-snapshots/demo/xlsx-dates.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-dates-narrow.png) · [웹 음수 시간](../verification/ribbon-snapshots/demo/xlsx-negative-time.png) · [데스크톱 설정](../verification/ribbon-snapshots/desktop/xlsx-dates.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-dates-narrow.png) · [데스크톱 음수 시간](../verification/ribbon-snapshots/desktop/xlsx-negative-time.png)
- **제한과 미확인** — 1904 음수 날짜와 시간은 WASM 셀에 #으로 보이며 지원하는 서식에 한해 선택 시 Excel 표시값을 별도로 안내한다. 붙여넣기 자동 변환은 키보드로 복사한 단일 날짜 값에 적용한다. 체계 변경 후 9999년을 넘는 날짜는 WASM에서 다섯 자리 연도로 표시될 수 있다. 기본 날짜 형식은 지역 설정에 따라 표시 순서가 다를 수 있다. Windows 설치판과 다른 Excel 빌드는 미검증이다. 웹과 데스크톱에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-821~830 셀 입력 상세.

## 2027-01-01 · postech 셀 타입 세부

- **완료** — [XLSX-801~810 셀 입력과 숫자 구분자](../docs/하나복오피스_XLSX_셀_입력과_숫자_구분자.md)를 구현했다. 선행 0과 긴 정수는 텍스트로 보존하고 16자리 이상 정수 입력 시 정밀도 안내를 표시한다. 파일 → 환경에서 소수 및 천 단위 구분자를 설정할 수 있다.
- **저장과 재열기** — 한국어 Excel 16.0.20729에서 최초 저장본과 재저장본 각각 38개의 셀 타입, 값과 수식을 대조했다. 과학 표기, 논리와 텍스트, 수식처럼 보이는 문자열, 빈 문자열과 빈 셀, 작은따옴표 입력을 구별했다.
- **검증** — 신규 테스트 4건, 전체 테스트 577건, 타입 검사, 패키지·웹·데스크톱 빌드, npm pack --dry-run, 기능 계약 1,188건, UI 매핑 검사와 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,955/3,000개(65.2%)다.
- **화면** — 웹과 데스크톱 빌드에서 셀 선택, 직접 입력, 키보드 이동과 취소, 동일 구분자 차단, 360px 폭 및 저장·재열기를 확인했다. 이전 XLSX-791~800 수식줄 테스트도 양쪽에서 통과했다. [웹 경고](../verification/ribbon-snapshots/demo/xlsx-precision.png) · [웹 설정](../verification/ribbon-snapshots/demo/xlsx-separators.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-separators-narrow.png) · [데스크톱 경고](../verification/ribbon-snapshots/desktop/xlsx-precision.png) · [데스크톱 설정](../verification/ribbon-snapshots/desktop/xlsx-separators.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-separators-narrow.png)
- **제한과 미확인** — 숫자 구분자는 문서를 열어 둔 동안의 신규 입력에 적용한다. 기존 표시 형식과 운영체제 설정은 유지한다. 이미 손실된 자릿수는 복원하지 못한다. Windows 설치판과 다른 Excel 빌드는 미검증이다. 웹과 데스크톱에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-811~820 날짜 일련번호.

## 2026-12-31 · postech 기존 함수 옵션 호환

- **완료** — [XLSX-791~800 기존 함수 옵션](../docs/하나복오피스_XLSX_기존_함수_옵션_호환.md)을 기존 수식줄에 연결했다. UNIQUE·FILTER·SORTBY 동적 배열 정보를 저장한다. 역방향 XLOOKUP, 와일드카드 XMATCH, 내림차순 MATCH의 중복값, 다중 영역 INDEX를 보정했다. VLOOKUP·HLOOKUP의 근사 일치와 OFFSET 음수 이동도 확인했다.
- **계산과 저장** — 한국어 Excel 16.0.20729에서 최초 저장본과 재저장본을 각각 다시 계산했다. 두 파일 모두 135개 수식과 196개 결과 셀이 일치했다. 보정된 식은 저장할 때 원식으로 되돌리며 사용자가 바꾼 분기는 유지한다.
- **검증** — 신규 자동 테스트 5건, 전체 테스트 573건, 타입 검사, 웹·데스크톱·패키지 빌드, npm pack --dry-run, 기능 계약 1,178건, UI 매핑과 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,945/3,000개(64.8%)다.
- **화면** — 직접 입력 매핑에 따라 리본 버튼을 추가하지 않았다. 웹과 데스크톱 빌드에서 각각 수식 13개의 수식줄 직접 입력, 키보드 확정, 다운로드와 재열기, 원본 셀 수정 후 재계산을 확인했다.
- **제한과 미확인** — 새 동적 배열은 다시 열기 전에는 첫 값만 보일 수 있다. 편집 중 수식줄에 호환 계산식이 보일 수 있다. 조회 보정은 같은 시트의 단순 참조를 대상으로 하고 와일드카드는 최대 4,096셀이다. Windows 설치판과 다른 Excel 빌드는 미확인이다. 웹과 데스크톱에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-801~810 셀 타입 세부.

## 2026-12-31 · postech 버전별 고급 함수

- **완료** — [XLSX-781~790 버전별 고급 함수](../docs/하나복오피스_XLSX_버전별_고급_함수_호환.md)를 수식 탭 함수 모음에 추가했다. ENCODEURL, GROUPBY, PIVOTBY, TRIMRANGE와 단일 셀 ISERROR를 지원한다. STOCKHISTORY, IMAGE, TRANSLATE, GETPIVOTDATA, FIELDVALUE는 삽입을 거부하고 기존 수식과 저장값을 보존한다.
- **계산과 저장** — WASM 저장·재열기와 한국어 Excel 16.0.20729에서 171개 결과가 일치했다. 집계와 빈 범위 정리는 구버전용 대체 수식을 함께 저장한다. 보존 전용 5종은 실행하지 않는 IF 분기에서 원문을 확인했다. 외부 오류와 일반 문자열이 혼동되지 않도록 저장 시 ISERROR의 결과를 보정한다.
- **검증** — 신규 테스트 6건, 전체 테스트 568건, 타입 검사, 웹·데스크톱·패키지 빌드와 npm pack --dry-run, 기능 계약 1,168건, UI 매핑 대조, 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 그룹 안에서 보존 전용 기능을 별도로 집계해 구현 지표는 1,935/3,000개(64.5%)다.
- **화면** — 웹과 데스크톱 빌드에서 각각 43건 통과. 키보드 이동, 360px 폭, 결과 범위 미리보기와 기존 내용 보호, 수식 저장 및 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-version.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-version-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-version.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-version-narrow.png)
- **제한과 미확인** — 집계는 머리글과 총계 없이 SUM·COUNT·AVERAGE만 지원한다. 키나 빈 범위가 바뀌면 고정된 결과 범위를 다시 지정해야 한다. 일부 외부 오류의 화면 표시와 저장 결과가 다를 수 있다. Windows 설치판, 다른 Excel 빌드와 실제 서비스 연결은 미검증이다. 웹·데스크톱에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-791~800 기존 함수 옵션.

## 2026-12-31 · postech 외부 큐브·데이터 함수 보존

- **완료** — [XLSX-771~780 외부 데이터 함수 10종](../docs/하나복오피스_XLSX_외부_데이터_함수_보존.md)을 함수 모음에 추가했다. 지원하지 않는 실행은 거부한다. 기존 수식과 저장값이 바뀔 때는 편집본 출력, 원본 저장, 시트 변환과 CSV 가져오기를 중단한다.
- **계산과 저장** — 합성 수식 11개의 원문·저장값을 WASM 편집과 재열기 두 차례에 걸쳐 대조했다. 한국어 Excel 16.0.20729에서 외부 함수를 실행하지 않는 IF 분기로 10개 함수의 수식이 유지되는 것을 확인했다.
- **검증** — 신규 테스트 6건, 전체 테스트 562건, 타입 검사, 웹·데스크톱·패키지 빌드와 npm pack --dry-run, 기능 계약 1,158건, UI 매핑 대조와 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 이번 10건은 보존 전용으로 분류해 구현 지표는 1,930/3,000개(64.3%)로 유지했다.
- **화면** — 웹과 데스크톱 빌드에서 각각 41건 통과. 키보드 선택, 360px에서 실행 제한 안내와 삽입 비활성화, 일반 셀 편집 후 재열기와 외부 수식 덮어쓰기 후 편집본 출력 차단을 확인했다. 내려받은 원본과 입력 파일은 바이트 단위로 같았다. [웹](../verification/ribbon-snapshots/demo/xlsx-external.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-external-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-external.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-external-narrow.png)
- **제한과 미확인** — 외부 서비스 호출과 XPath 계산을 지원하지 않으며 저장된 결과가 최신이 아닐 수 있다. Windows 설치판과 다른 Excel 빌드는 미확인이다. 웹·데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-781~790 버전별 고급 함수.

## 2026-12-31 · postech 레거시 분포 함수 호환 3

- **완료** — [XLSX-761~770 레거시 분포와 CEILING 음수 배수 처리](../docs/하나복오피스_XLSX_레거시_분포_함수_호환_3.md)를 수식 탭의 함수 모음에 추가했다. 정규·포아송·t·와이블 분포와 t검정·z검정, 음수 배수 올림을 지원하고 각 항목의 현대 함수와 입력 순서를 안내한다.
- **계산과 저장** — 한국어 Excel 16.0.20729에서 원식·갤러리 수식·현대 함수 3,421세트를 비교했다. WASM 원식에서 차이가 있던 POISSON 20건, TINV 16건, TTEST 163건, WEIBULL 8건, ZTEST 49건, CEILING 16건을 보정했다. 갤러리 수식의 Excel 재계산과 WASM 저장 전후 결과가 모두 일치했다(숫자 상대 허용 오차 1e-12).
- **검증** — 신규 테스트 8건, 전체 테스트 556건(단일 워커), 타입 검사, 웹·데스크톱·패키지 빌드, npm pack --dry-run, 계약 1,148건, UI 매핑 대조 및 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,930/3,000개(64.3%)다.
- **화면** — 웹과 데스크톱 빌드에서 각각 39건 통과. 키보드 선택, 순환 참조 차단, 360px 미리보기, 레거시 함수 이름·계산값·오류·표시 형식 저장과 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-historical.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-historical-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-historical.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-historical-narrow.png)
- **제한과 미확인** — 보정은 갤러리에서 새로 삽입하는 수식에 적용한다. Windows 설치판과 다른 Excel 빌드는 미확인이다. 웹·데스크톱 빌드에는 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-771~780 외부 큐브·데이터 함수.

## 2026-12-31 · postech 레거시 분포 함수 호환 2

- **완료** — [XLSX-751~760 레거시 분포 함수 10종](../docs/하나복오피스_XLSX_레거시_분포_함수_호환_2.md)을 수식 탭의 함수 모음에 추가했다. F분포·감마분포·초기하분포·로그정규분포·음이항분포·정규분포를 지원하고 각 항목의 현대 함수와 입력 순서를 안내한다.
- **계산과 저장** — 한국어 Excel 16.0.20729에서 원식·갤러리 수식·현대 함수 2,590세트를 비교했다. WASM 원식에서 차이가 있던 FTEST 45건, GAMMADIST 9건, HYPGEOMDIST 114건, NEGBINOMDIST 24건을 보정했다. 갤러리 수식의 Excel 재계산과 WASM 저장 전후 결과가 모두 일치했다(숫자 상대 허용 오차 1e-12).
- **검증** — 신규 테스트 8건, 전체 테스트 548건(단일 워커), 타입 검사, 웹·데스크톱·패키지 빌드, npm pack --dry-run, 계약 1,138건, UI 매핑 대조 및 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,920/3,000개(64%)다.
- **화면** — 웹과 데스크톱 빌드에서 각각 38건 통과. 키보드 선택, 순환 참조 차단, 360px 미리보기, 레거시 함수 이름·계산값·오류·표시 형식 저장과 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-compat.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-compat-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-compat.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-compat-narrow.png)
- **제한과 미확인** — 보정은 갤러리에서 새로 삽입하는 수식에 적용한다. Windows 설치판과 다른 Excel 빌드는 미확인이다. 웹·데스크톱 빌드에는 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-761~770 레거시 분포 호환 3.

## 2026-12-31 · postech 레거시 분포 함수 호환 1

- **완료** — [XLSX-741~750 레거시 분포 함수 10종](../docs/하나복오피스_XLSX_레거시_분포_함수_호환_1.md)을 수식 탭의 함수 모음에 추가했다. 베타·이항·카이제곱·지수분포와 신뢰구간 반폭, 공분산을 지원하고 대응하는 현대 함수를 안내한다.
- **계산과 저장** — 한국어 Excel 16.0.20729에서 레거시 원식·갤러리 수식·현대 함수 2,038세트가 일치했다. WASM 원식의 차이 257건 중 229건을 갤러리에서 보정했다. 보정 후 2,010건은 Excel과 일치했고(숫자 상대 허용 오차 1e-12) 나머지 28건은 두 엔진의 기준값을 따로 저장하고 재열어 비교했다.
- **검증** — 신규 테스트 7건, 전체 테스트 540건(단일 워커), 타입 검사, 웹·데스크톱·패키지 빌드, npm pack --dry-run, 계약 1,128건, UI 매핑 대조와 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,910/3,000개(63.7%)다.
- **화면** — 웹과 데스크톱 빌드에서 각각 37건 통과. 키보드 선택, 순환 참조 차단, 360px 미리보기, 레거시 함수 이름·계산값·오류·표시 형식 저장과 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-classic.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-classic-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-classic.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-classic-narrow.png)
- **제한과 미확인** — CRITBINOM의 기준 확률이 누적확률과 일치하는 경계 28건에서 Excel과 WASM의 정수 결과가 1만큼 달랐다. 보정은 갤러리에서 새로 삽입하는 수식에 적용한다. Windows 설치판과 다른 Excel 빌드는 미확인이다. 웹·데스크톱 빌드에는 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-751~760 레거시 분포 호환 2.

## 2026-12-31 · postech 레거시 집계 함수 호환

- **완료** — [XLSX-731~740 레거시 집계 함수 10종](../docs/하나복오피스_XLSX_레거시_집계_함수_호환.md)을 수식 탭의 함수 모음에 추가했다. 표준편차·분산, 순위·백분위수·사분위수, 최빈값과 선형 예측을 지원하고 각 항목에 대응하는 현대 함수를 안내한다.
- **계산과 저장** — 한국어 Excel 16.0.20729에서 레거시 원식·갤러리 수식·현대 함수 1,900세트를 대조했다. WASM 원식의 차이 178건을 갤러리에서 보정했다. 갤러리 수식은 Excel 재계산과 WASM 저장 전후 검사에서 모두 기준값과 일치했다(숫자 상대 허용 오차 1e-12).
- **검증** — 신규 테스트 7건, 전체 테스트 533건(단일 워커), 타입 검사, 웹·데스크톱·패키지 빌드, npm pack --dry-run, 계약 1,118건, UI 매핑 및 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,900/3,000개(63.3%)다.
- **화면** — 웹과 데스크톱 빌드에서 각각 36건 통과. 키보드 탐색, 순환 참조 차단, 360px 미리보기, 레거시 함수 이름·계산 결과·오류·표시 형식 저장과 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-aggregate.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-aggregate-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-aggregate.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-aggregate-narrow.png)
- **제한과 미확인** — 보정은 갤러리에서 새로 삽입하는 수식에 적용한다. MODE는 집계에서 제외되는 텍스트와 논리값 상수를 생략한다. Windows 설치판과 다른 Excel 빌드는 미확인이다. 웹·데스크톱 빌드에는 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-741~750 레거시 분포 호환 1.

## 2026-12-31 · postech 특수 통계와 공학 함수

- **완료** — [XLSX-721~730 특수 통계와 공학 함수 10종](../docs/하나복오피스_XLSX_특수_통계와_공학_함수.md)을 수식 탭의 함수 모음에 추가했다. 조건별 표본·모집단 분산, 오차 함수와 여오차 함수, 피셔 변환과 역변환, 표준 정규분포 밀도 및 논리값·텍스트를 포함한 분산을 지원한다.
- **계산과 저장** — 한국어 Excel 16.0.20729와 WASM의 원식 결과 1,176건 중 논리값 처리 12건과 피셔 변환·역변환의 경계값 9건에서 차이를 확인했다. 갤러리 수식을 보정해 Excel 재계산과 WASM 저장 전후 결과가 모두 일치했다(숫자 상대 허용 오차 1e-12).
- **검증** — 신규 테스트 8건, 전체 테스트 526건(단일 워커), 타입 검사, 웹·데스크톱·패키지 빌드, npm pack --dry-run, 계약 1,108건, UI 매핑 및 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,890/3,000개(63%)다.
- **화면** — 웹과 데스크톱 빌드에서 각각 35건 통과. 키보드 탐색, 순환 참조 차단, 360px 미리보기, 계산 결과·오류·표시 형식 저장과 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-extended.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-extended-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-extended.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-extended-narrow.png)
- **제한과 미확인** — 보정은 함수 모음에서 새로 삽입하는 수식에 적용한다. Windows 설치판과 다른 Excel 빌드는 미확인이다. 웹·데스크톱 빌드에는 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-731~740 레거시 집계 호환.

## 2026-12-31 · postech 데이터베이스 집계 함수

- **완료** — [XLSX-711~720 데이터베이스 집계 함수 10종](../docs/하나복오피스_XLSX_데이터베이스_집계_함수.md)을 기존 수식 탭의 함수 모음에 추가했다. 열 이름·번호·셀 참조와 DCOUNT·DCOUNTA의 필드 생략, 조건 행과 열의 조합을 지원한다.
- **계산과 저장** — 한국어 Excel 16.0.20729의 합성 사례 1,212건에서 WASM 원식의 DGET 결과 4건이 달랐다. 대상 필드가 비어 있는 행을 제외하도록 갤러리 수식을 보정했다. 갤러리 수식은 Excel 재계산과 WASM 저장 전후 검사에서 모두 기준값과 일치했다(숫자 상대 허용 오차 1e-12).
- **검증** — 신규 테스트 6건, 전체 테스트 518건(단일 워커), 타입 검사, 웹·데스크톱·패키지 빌드, npm pack --dry-run, 계약 1,098건, UI 매핑 대조와 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,880/3,000개(62.7%)다.
- **화면** — 웹과 데스크톱 빌드에서 각각 34건 통과. 키보드 선택, 순환 참조 차단, 360px 미리보기, 저장 후 계산 결과와 숫자 표시 형식 보존을 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-database.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-database-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-database.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-database-narrow.png)
- **제한과 미확인** — DGET 보정은 갤러리에서 새로 삽입한 수식에 적용한다. Windows 설치판과 다른 Excel 빌드는 미확인이다. 웹·데스크톱 빌드에는 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-721~730 특수 통계·공학.

## 2026-12-31 · postech 복소수 특수 함수와 베셀 함수

- **완료** — [XLSX-701~710 복소수 특수 함수 6종과 베셀 함수 4종](../docs/하나복오피스_XLSX_복소수_특수_함수와_베셀_함수.md)을 수식 탭의 함수 모음에 추가했다. 허수 단위, 0 근처의 분모, 차수 절삭과 정의역 오류를 확인했다. 큰 입력의 BESSELI 계산은 차수별 비율을 사용해 기준 Excel과의 차이를 줄였다.
- **계산과 저장** — 한국어 Excel 16.0.20729에서 원식과 갤러리 수식 3,880건을 재계산했다. WASM과 오류 코드가 모두 일치했다. 복소수 문자열 105건과 베셀 근삿값 1,201건의 차이는 각각 기록해 저장 전후 대조했다. 베셀 함수의 최대 상대 차이는 BESSELJ(8.5,2)에서 약 0.00704%였다.
- **검증** — 신규 테스트 8건, 전체 테스트 512건(단일 워커), 타입 검사, 웹·데스크톱·패키지 빌드, npm pack --dry-run, 계약 1,088건, UI 매핑 대조와 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,870/3,000개(62.3%)다.
- **화면** — 웹과 데스크톱 빌드에서 각각 33건 통과. 키보드 선택, 순환 참조 차단, 360px 미리보기와 입력 버튼, 저장 후 허수 단위·차수와 숫자 표시 형식 보존을 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-special.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-special-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-special.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-special-narrow.png)
- **제한과 미확인** — Windows 설치판과 다른 Excel 빌드는 미확인이다. 웹·데스크톱 빌드에는 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-711~720 데이터베이스 집계.

## 2026-12-30 · postech 복소수 변환 함수

- **완료** — 수식 탭 함수 모음에 [XLSX-691~700 복소수 변환 함수](../docs/하나복오피스_XLSX_복소수_변환_함수.md)를 추가했다. 지수, 자연로그·상용로그·밑이 2인 로그, 거듭제곱, 제곱근, 사인·코사인·탄젠트와 쌍곡사인을 지원한다.
- **계산과 저장** — 한국어 Excel 16.0.20729에서 원식과 갤러리 수식 2,884건을 재계산했다. WASM과 비교해 2,516건은 문자열과 오류 코드가 일치했다. 표기나 끝자리가 다른 368건은 두 결과를 각각 기록하고 허수 단위 및 성분별 오차를 검사했다. 0의 로그와 거듭제곱, 큰 지수의 계산 한계와 셀 변경 후 재계산을 확인했다.
- **검증** — 신규 테스트 8건, 전체 테스트 504건(단일 워커), 타입 검사, 웹·데스크톱·패키지 빌드, npm pack --dry-run, 계약 1,078건, UI 매핑 대조와 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,860/3,000개(62%)다.
- **화면** — 웹과 데스크톱 빌드에서 각각 32건 통과. 키보드 선택, 순환 참조와 범위 입력 차단, 360px 미리보기와 입력 버튼, 저장 후 복소수 문자열 및 표시 형식 보존을 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-transform.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-transform-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-transform.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-transform-narrow.png)
- **제한과 미확인** — 문자열을 직접 비교하면 수치 표기 차이가 영향을 줄 수 있다. Windows 설치판과 다른 Excel 버전은 미확인이다. 웹·데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-701~710 복소수 특수 함수.

## 2026-12-30 · postech 복소수 기본 함수

- **완료** — 수식 탭의 함수 모음에 [XLSX-681~690 복소수 기본 함수](../docs/하나복오피스_XLSX_복소수_기본_함수.md)를 추가했다. 복소수 만들기와 절댓값, 허수부와 실수부, 편각, 켤레복소수와 사칙연산을 지원한다. IMSUM과 IMPRODUCT는 현재 시트의 범위도 받는다.
- **계산과 저장** — 한국어 Excel 16.0.20729에서 원식과 갤러리 수식 2,827건을 대조했다. WASM 저장 전후 숫자는 상대 오차 1e-12 이내였고 문자열과 오류 코드는 일치했다. 공백, 빈 셀과 빈 문자열, i와 j 혼용 및 0으로 나누기를 확인했다. 기준 Excel은 MAP을 지원하지 않아 원래 복소수 함수로 계산하도록 했다.
- **검증** — 신규 테스트 7건, 전체 테스트 496건(단일 워커), 타입 검사, 웹·데스크톱·패키지 빌드, npm pack --dry-run, 계약 1,068건, UI 매핑 대조와 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,850/3,000개(61.7%)다.
- **화면** — 웹과 데스크톱 빌드에서 각각 31건 통과. 키보드 선택, 순환 참조 차단, 360px 화면의 미리보기와 입력 버튼, 저장한 복소수 문자열과 참조 수식 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-complex.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-complex-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-complex.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-complex-narrow.png)
- **제한과 미확인** — 창 높이에 따라 수식 미리보기를 보려면 함수 모음 안에서 아래로 스크롤해야 한다. Windows 설치판과 다른 Excel 버전은 미확인이다. 웹·데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-691~700 복소수 변환 함수.

## 2026-12-30 · postech 공학 비트 연산

- **완료** — [XLSX-671~680 비트 연산](../docs/하나복오피스_XLSX_공학_비트_연산.md)을 수식 탭 함수 모음에 추가했다. 8진수 변환 3종, 비트 논리 연산과 이동 5종, DELTA와 GESTEP으로 구성한다.
- **계산과 저장** — 한국어 Excel 16.0.20729에서 원식과 갤러리 수식 2,276건을 대조했다. Rust·WASM 저장 전과 재열기 후 숫자, 문자열과 오류 코드가 모두 일치했다. 30비트 부호, 48비트 상한, 논리값 처리와 음수 이동량을 확인했다.
- **검증** — 신규 단위 테스트 8건, 전체 테스트 489건(단일 워커), 타입 검사, 웹·데스크톱·패키지 빌드, npm pack --dry-run, 계약 1,058건, UI 매핑 대조, 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,840/3,000개(61.3%)다.
- **화면** — 웹과 데스크톱 빌드에서 각각 30건 통과. 키보드 전환, 순환 참조 차단, 360px 화면의 미리보기와 입력 버튼, 저장 후 기존 내용 교체 확인을 검사했다. [웹](../verification/ribbon-snapshots/demo/xlsx-bitwise.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-bitwise-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-bitwise.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-bitwise-narrow.png)
- **제한과 미확인** — Windows 설치판, 다른 Excel 버전 및 LET 미지원 환경은 미확인이다. 웹 빌드는 Node 힙 800MB에서 중단되어 1,024MB로 재실행해 통과했다. 웹·데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-681~690 복소수 기본 함수.

## 2026-12-30 · postech 공학 단위와 진법 변환

- **완료** — [XLSX-661~670 단위·진법](../docs/하나복오피스_XLSX_공학_단위와_진법_변환.md)을 기존 수식 탭 함수 모음에 추가했다. CONVERT와 2진수·10진수·16진수에서 변환하는 함수 9종을 지원한다. 단위 기호의 대소문자, 접두어, 음수의 2의 보수 표현, 자릿수와 앞자리 0을 보존한다.
- **계산과 저장** — 한국어 Excel 16.0.20729에서 원식과 갤러리 수식 1,396건을 대조했다. Rust·WASM 저장 전후 숫자는 상대 오차 1e-12 이내였고 문자열과 오류 코드는 모두 일치했다. 단위 기호를 셀로 지정한 수식에서도 값과 단위를 바꾸어 428건을 다시 확인했다.
- **검증** — 신규 단위 테스트 7건, 전체 테스트 481건(단일 워커), 타입 검사, 웹·데스크톱·패키지 빌드, npm pack --dry-run, 계약 1,048건, UI 매핑 대조, 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,830/3,000개(61%)다.
- **화면** — 웹과 데스크톱 빌드에서 각각 29건 통과. 키보드 전환, 기존 셀 보호, 360px 화면의 미리보기와 입력 버튼, XLSX를 다시 열었을 때 표시 형식과 문자열 보존을 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-engineering.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-engineering-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-engineering.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-engineering-narrow.png)
- **제한과 미확인** — Windows 설치판, 다른 Excel 버전 및 LET·IFNA 미지원 환경은 미확인이다. 웹·데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-671~680 공학 비트 연산.

## 2026-12-30 · postech 고급 금융 함수

- **완료** — [XLSX-651~660 고급 금융 함수](../docs/하나복오피스_XLSX_고급_금융_함수.md)를 기존 수식 탭 함수 모음에 연결했다. 단기 국채 가격·수익률, 첫 이표와 마지막 이표가 불규칙한 채권, 감가상각, DISC 음수 할인율과 IRR 복수 근을 지원한다. 입력 날짜와 이율, 직접 순환 참조를 확인하고 셀 참조와 기존 표시 형식을 보존한다.
- **계산과 저장** — 한국어 Excel 16.0.20729에서 원식과 갤러리 수식 912건을 대조했다. Rust·WASM 저장 전후 843건은 오류가 같거나 상대 오차 1e-12 이내였다. ODDFYIELD 54건과 IRR 15건은 반복 계산의 수치 차이가 있어 양쪽 값을 별도로 기록했다. 긴 수식의 전체 문자 수에 따라 검증용 통합 문서 입력을 나눴다.
- **검증** — 신규 단위 테스트 7건, 전체 테스트 474건(단일 워커), 타입 검사, 웹·데스크톱·패키지 빌드, npm pack --dry-run, 계약 1,038건, UI 매핑 대조, 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,820/3,000개(60.7%)다.
- **화면** — 웹과 데스크톱 빌드에서 각각 28건 통과. 키보드로 선택을 전환하고 입력값과 결과를 저장한 뒤 다시 열었다. [웹](../verification/ribbon-snapshots/demo/xlsx-advanced.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-advanced-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-advanced.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-advanced-narrow.png)
- **제한과 미확인** — Windows 설치판, 다른 Excel 버전 및 LET 미지원 환경은 미확인이다. 웹·데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-661~670 공학 기수 변환.

## 2026-12-30 · postech 채권 이표 함수

- **완료** — [XLSX-641~650 채권 이표 함수](../docs/하나복오피스_XLSX_채권_이표_함수.md)를 수식 탭 함수 모음에 추가했다. 채권 수익률, 듀레이션 2종, 이표 일정 6종, 단기 국채의 채권 등가 수익률을 지원한다. 통합 검색에서도 채권·이표·수익률·듀레이션으로 함수 모음을 찾을 수 있다.
- **계산과 저장** — 한국어 Excel 16.0.20729에서 원식과 갤러리 수식 1,315건을 비교했다. Rust·WASM 저장 전후 1,309건은 오류가 같거나 상대 오차 1e-12 이내였다. 반기 지급 채권 YIELD 6건의 수치 차이(약 2.86e-11)는 Excel과 WASM 값을 각각 기록했다. 윤년, 월말, 일수 기준 0~4와 입력 셀 변경 시 재계산을 확인했다.
- **검증** — 신규 단위 테스트 6건, 전체 테스트 467건(단일 워커), 타입 검사, 웹·데스크톱·패키지 빌드, npm pack --dry-run, 계약 1,028건, UI 매핑 대조, 릴리스 검사 12건 통과. 공통 Office 기준 검사는 dry-run이다. 구현 지표는 1,810/3,000개(60.3%)다.
- **화면** — 웹·데스크톱 빌드에서 각 27건 통과. 웹 달력·감가상각 2건은 시트 표시 시간 초과 후 재실행에서 통과했다. 키보드 선택, 좁은 화면, 저장과 재열기를 확인했다. [웹](../verification/ribbon-snapshots/demo/xlsx-coupon.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-coupon-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-coupon.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-coupon-narrow.png)
- **제한과 미확인** — Windows 설치판, 다른 Excel 버전 및 LET 미지원 환경은 미확인이다. 웹·데스크톱 빌드에 500 kB 초과 청크 경고가 남았다.
- **다음** — XLSX-651~660 고급 금융 함수.

## 2026-12-30 · 리본 UI/UX 개선 (빠른 실행·통합 명령 검색·시각 계층)

- **통합 명령 검색 확장**: `OfficeRibbon`의 상단 검색(`어떤 작업을 원하시나요?`)에서 `v0.2.0` 신규 고급 기능(자동 목차, 수식 갤러리, 언어·맞춤법, 문서 보호, 함수 모음 150종, 머리글·바닥글, 구역, 변경 추적, 댓글, 편지 병합, 콘텐츠 컨트롤, 접근성 검사, 인쇄·PDF 등)을 바로 검색하고 클릭 또는 Enter로 실행할 수 있게 연결했다.
- **자주 쓰는 기능 전면 배치**: 좌측 빠른 실행 바에 `인쇄·PDF`, `원본 다운로드`를 전면 배치하고, 미저장(`unsaved`) 상태일 때 저장 버튼을 브랜드 네이비 알약(`hb-save-dirty`)으로 강조 표시했다.
- **시각 완성도 개선**: 활성 탭 하단 강조선(`border-b-2`), 맥락 탭(`표`·`그림`) 앰버 배지 구분, 필 툴바 경계·입체감 보정, 글꼴 입력란 폭 확대(`96px → 114px`, 김정철고딕 잘림 해소), 상태 표시줄 활성 배율 강조를 적용했다.

## 2026-12-30 · 슬라이드(`pptxgenjs`) 등 동적 청크 로드 실패 복구

- 배포 갱신 직후 구 탭에서 이전 해시 청크(`pptxgen.es-*.js` 등)를 요청해 404가 발생하는 현상을 방지하기 위해 `demo/main.tsx`(및 `hanabok-os/src/main.tsx`)에 `vite:preloadError` 1회 자동 새로고침 복구 로직을 추가했다.
- `useOfficeFile.ts`의 `reportError`에서 동적 모듈 로드 실패 시 영문 원시 URL 대신 한글 새로고침 안내를 표시하도록 개선하고, `demo/index.html` 제목을 `v0.2.0`으로 갱신했다.

## 2026-12-30 · DOCX 다이얼로그 지연 로딩 분리 및 MS Office 2019 실측

- `DocxEditorPanel`의 39개 DOCX 다이얼로그·패널을 `React.lazy` + `Suspense`로 분리해 초기 청크 크기를 **908.0 kB (gzip 232.1 kB) → 463.6 kB (gzip 138.9 kB)**로 약 49% 경량화했다.
- 로컬 Microsoft Office 2019(`HomeStudent2019Retail`, `16.0.19127.21032`)에서 `npm run verify:office` 실측을 수행해 `golden-docx`(Word, 2쪽·표 1개), `golden-xlsx`(Excel, 수식 5건·이름 범위·가로 인쇄), `golden-pptx`(PowerPoint, 2슬라이드·16:9) 3종 모두 `ok: true`를 확인하고 [office-capture.json](../reports/office-capture.json)을 갱신했다.

## 2026-12-30 · GitHub Actions 간소화 (`hanabok-os` 전환 반영)

- `hanabok-os`의 소스 동기화(`npm run sync:office`) 구조 전환에 따라 구 `.tgz` 자동 출시·`saenuree3` 알림용 `.github/workflows/release.yml`과 `scripts/automation/`을 제거했다.
- `.github/workflows/ci.yml`을 순수 `hanabok-office` 품질 검증(`typecheck`, `test`, `verify:gate`, `build`, `build:demo`, `build:desktop`) 전용으로 간소화했다.

## 2026-12-30 · v0.2.0 릴리스 준비 및 `postech` 통합

### 주요 변경

- **`postech` 통합 (`b2f05a4`)**: `DOCX-381~700`(32커밋, DOCX 전 구간 완료) 및 `XLSX-401~550`(15커밋, 수학·삼각·쌍곡선·행렬·문자·달력·참조·동적 배열·람다·정보 검사·기술 통계·분위수 함수) 총 470개 호환 기능을 `main`에 반영했다. 구현 지표는 **1,710 / 3,000개(57%)**다.
- **웹 패키지 저장 경계 및 자동 출시**: 라이브러리 빌드에서 `IndexedDB`·`localStorage` 직접 접근을 제외하고 호스트 포트(`OfficeFilePort` / `OfficeWorkspacePort`)로 위임하며(`DocxLanguagePane`도 `__HANABOK_HOST_PACKAGE__` 빌드에서는 메모리 설정으로 폴백), `v0.2.0` 태그 기반 GitHub Release 및 `saenuree3` 호스트 알림(`hanabok_product_released`) 파이프라인을 적용한다.
- **버전 상향**: 호스트가 SHA-256으로 고정한 `0.1.0`과 분리된 신규 정식 릴리스를 위해 `package.json`과 `package-lock.json`을 `0.2.0`으로 상향했다.

### 검증 결과

- `npm run typecheck`, `npm run verify:contracts`(928건 / 3,000기능), `npm run verify:gate`(`CORE-100`), `node verification/generate-ui-mappings.mjs --check`(1,000·3,000기능) 통과.
- `scripts/automation/check-port.ts` 타입 호환성 검사, `scripts/automation` 단위 테스트 7건 및 `package_release.py` 로컬 패키지·매니페스트 검증 통과.
- `npm run build`, `npm run build:demo`, `npm run build:desktop`, `npm pack --dry-run` 통과.
- 단위 테스트 412건 중 411건 통과 (`CORE-229`는 로컬 Node v20.11.0의 ESM 감지 제한으로 `--experimental-detect-module` 적용 시 4/4 통과 확인, CI 기준 Node 24.16.0).

### 미확인 사항과 다음 작업

- `v0.2.0` 태그 푸시 후 GitHub Actions(`release.yml`)의 실제 Release 게시 및 `saenuree3` 수신 워크플로 연동 확인.
- Windows 설치판 실기 검증 및 `XLSX-551~` 연속 확률분포 등 잔여 호환 기능 개발.
