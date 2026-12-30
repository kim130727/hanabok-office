# XLSX-711~720 데이터베이스 집계 함수

수식 탭에서 **함수 모음 → 데이터베이스**를 선택한다. 아래 함수명은 Microsoft의 각 함수 설명으로 연결된다.

| 기능 | 함수 | 결과 |
| --- | --- | --- |
| XLSX-711 | [DSUM](https://support.microsoft.com/en-us/excel/functions/dsum-function) | 조건에 맞는 숫자의 합계를 구합니다. |
| XLSX-712 | [DAVERAGE](https://support.microsoft.com/en-us/excel/functions/daverage-function) | 조건에 맞는 숫자의 평균을 구합니다. |
| XLSX-713 | [DCOUNT](https://support.microsoft.com/en-us/excel/functions/dcount-function) | 숫자가 있는 행을 셉니다. 필드를 생략하면 일치하는 모든 행을 셉니다. |
| XLSX-714 | [DCOUNTA](https://support.microsoft.com/en-us/excel/functions/dcounta-function) | 비어 있지 않은 셀을 셉니다. 필드를 생략하면 일치하는 모든 행을 셉니다. |
| XLSX-715 | [DGET](https://support.microsoft.com/en-us/excel/functions/dget-function) | 조건과 일치하는 행에서 비어 있지 않은 대상 값이 하나일 때 그 값을 가져옵니다. |
| XLSX-716 | [DMAX](https://support.microsoft.com/en-us/excel/functions/dmax-function) | 조건에 맞는 숫자 중 최댓값을 구합니다. |
| XLSX-717 | [DMIN](https://support.microsoft.com/en-us/excel/functions/dmin-function) | 조건에 맞는 숫자 중 최솟값을 구합니다. |
| XLSX-718 | [DPRODUCT](https://support.microsoft.com/en-us/excel/functions/dproduct-function) | 조건에 맞는 숫자를 모두 곱합니다. |
| XLSX-719 | [DSTDEV](https://support.microsoft.com/en-us/excel/functions/dstdev-function) | 조건에 맞는 숫자의 표본 표준 편차를 구합니다. |
| XLSX-720 | [DSTDEVP](https://support.microsoft.com/en-us/excel/functions/dstdevp-function) | 조건에 맞는 숫자의 모집단 표준 편차를 구합니다. |

## 입력 예시

데이터를 A1:C4에, 조건을 E1:F3에 입력한다. 두 범위 모두 첫 행이 열 제목이다.

| A 품목 | B 지역 | C 금액 |
| --- | --- | ---: |
| 사과 | 서울 | 100 |
| 배 | 서울 | 200 |
| 사과 | 부산 | 50 |

| E 지역 | F 금액 |
| --- | --- |
| 서울 | >=150 |
| 부산 | |

- `DSUM(A1:C4,"금액",E1:F3)`은 서울에서 금액이 150 이상인 행과 부산인 행을 합쳐 250을 반환한다. 같은 행의 조건은 모두 충족해야 하며 서로 다른 조건 행 중 하나라도 충족하면 해당 레코드를 한 번 집계한다.
- `DAVERAGE(A1:C4,3,E1:F3)`은 세 번째 열을 사용해 125를 반환한다. 열 번호는 데이터 범위 왼쪽에서 1부터 센다.
- `DCOUNT(A1:C4,,E1:F3)`은 필드를 생략해 일치하는 행 2개를 센다. DCOUNTA도 필드를 생략할 수 있다.
- `DGET(A1:C4,A1,E1:F2)`은 A1의 제목을 필드로 사용해 ‘배’를 반환한다. 조건을 E1:F3으로 넓히면 값이 두 개이므로 `#NUM!`이다.

## 계산 및 저장

- 현재 시트의 왼쪽 위부터 오른쪽 아래까지, 제목과 데이터가 있는 두 행 이상의 범위를 받는다. 범위당 최대 100,000셀이다. 결과 셀이 인수 범위나 필드 참조와 겹치면 입력을 막는다. 다른 시트, 이름 범위, 중첩 수식은 이 갤러리에서 받지 않는다.
- 일반 집계 함수 9개는 입력한 함수의 원식을 저장한다. DGET은 빈 필드를 제외한 값의 개수가 0이면 `#VALUE!`, 2개 이상이면 `#NUM!`을 표시한다. 고정 버전 WASM 엔진이 빈 필드까지 중복으로 판단하는 경우를 위해 DGET은 보정 수식을 저장한다.
- 보정 수식은 DCOUNTA로 값 개수를 확인한다. 원식이 오류이고 값이 하나라면 REDUCE로 범위의 끝 행을 바꾸며 이진 탐색하고 INDEX로 값을 가져온다. 원본과 조건을 셀 참조로 유지한다. 수식 입력줄에 직접 입력한 원식이나 기존 문서의 수식을 일괄 변경하지 않는다.

## 검증 범위

- [합성 데이터](../verification/office-oracle/xlsx-database-cases.mjs)와 [한국어 Excel 16.0.20729 실측값](../verification/office-oracle/xlsx-database-baseline.json) 1,212건을 사용했다. 숫자와 텍스트, 빈 셀, 잘못된 필드, 복합 조건, 같은 열의 상하한, 와일드카드, 일치 없음과 중복을 포함한다.
- `verification/office-oracle/capture-xlsx-gallery.ps1 -Group database`로 원식과 삽입 수식을 Excel에서 재계산했다. WASM의 저장 전후 결과와 함께 비교해 오류 코드와 문자열은 동일하고 숫자는 상대 허용 오차 1e-12 이내였다. Excel 원식 대비 WASM 원식에서 달랐던 DGET 4건도 갤러리 수식으로 일치했다.
- [단위 테스트](../tests/xlsx/database-functions.test.mjs)에서 원본 변경 시 재계산, 덮어쓰기 확인, 오래된 선택 차단과 재열기를 확인한다. [화면 테스트](../verification/xlsx/integer-functions.spec.mjs)는 웹과 데스크톱 빌드에서 키보드 선택, 좁은 화면, 수식과 계산값 저장 및 재열기를 확인한다.
- 다른 Excel 빌드, Windows 설치판, 사용자 지정 수식 조건과 대규모 데이터의 성능은 미확인이다.
