# XLSX-461~470 문자 분리 함수

셀을 선택하고 **수식 → 함수 모음 → 문자 분리**에서 함수를 고른다. 인수 칸에는 괄호 안에 들어갈 내용만 입력한다. 예를 들어 `"서울,부산;광주,제주", ",", ";"`를 TEXTSPLIT에 입력하면 두 행과 두 열에 네 도시를 기록한다. 수식과 결과 범위를 미리 확인한 후 **수식 넣기**를 누른다.

| 기능 | 함수 | 사용 방법 |
| --- | --- | --- |
| 461~462 | TEXTBEFORE, TEXTAFTER | 구분자 앞이나 뒤를 가져온다. 순번 -1은 마지막 일치, 일치 모드 1은 대소문자 무시, 끝 일치 1은 문자열 경계도 일치로 처리한다. 마지막 인수는 찾지 못했을 때 반환할 값이다. |
| 463 | TEXTSPLIT | 텍스트, 열 구분자, 행 구분자, 빈값 무시, 일치 모드, 채울 값 순이다. 행만 나누려면 `A1, , ";"`를 입력한다. |
| 464~465 | ARRAYTOTEXT, VALUETOTEXT | 범위 또는 단일 값을 문자열로 변환한다. 형식 1에서는 문자열에 따옴표가 붙는다. |
| 466~467, 469 | ASC, DBCS, JIS | 반각·전각을 변환한다. JIS는 DBCS로 저장한다. |
| 468 | UPPER, LOWER | 대문자 또는 소문자로 변환한다. |
| 470 | FINDB | 한국어 Excel의 바이트 위치를 사용한다. `"글", "한글"`의 결과는 3이다. |

## 배열과 참조

- 같은 시트의 텍스트 셀 또는 문자열을 분리한다. 구분자는 방향별로 큰따옴표로 묶은 문자열 한 개다. 연속된 쉼표로 선택 인수를 건너뛸 수 있다. 모드는 0·1 또는 FALSE·TRUE를 받는다.
- 입력은 문자열 상수 255자, 텍스트 셀 4,096자, 출력은 32×32셀까지다. 셀 참조는 미리보기와 입력 직전에 읽고 편집 버전을 확인한다. 출력이 입력과 겹치거나 시트를 벗어나면 중단한다. 첫 셀은 교체 확인을 받고 나머지 셀에 내용이 있으면 전체 입력을 취소한다.
- WASM에서 배열 수식의 첫 항목만 표시되는 제약이 있어 INDEX로 각 위치를 지정한다. 전체를 한 번에 편집한다. 원본 셀이 바뀌면 고정한 범위 안에서 재계산한다. 결과 크기가 바뀌면 빈 범위에 다시 입력한다.
- 원식 미지원 시 TEXTBEFORE와 TEXTAFTER는 LET·SUBSTITUTE·FIND를 사용한다. TEXTSPLIT은 문자열 상수에 한해 분리한 문자열을 대체값으로 저장하고, 셀 참조에는 LET·SEQUENCE·FILTER를 쓴다. 기존 수식과 수식 입력줄에서 직접 작성한 식은 그대로 둔다.

## 검증과 한계

한국어 Windows Excel 16.0.20729에서 원식과 함수 모음 수식을 비교했다. 137건 중 TEXTBEFORE·TEXTAFTER 35건, TEXTSPLIT의 개별 결과 28건, JIS 3건은 원식이 `#NAME?`였다. 이 66건은 함수 명세 예제와 DBCS에 근거해 기대값을 별도로 정했다. 나머지 71건은 Excel 원식의 계산값과 비교했다. 호환 수식 137건은 Excel 재계산 및 WASM 저장 전후에 모두 기대값과 일치했다.

- [비교 데이터](../verification/office-oracle/xlsx-split-baseline.json)의 `originalExcel`은 미지원 원식의 실제 결과다. `excel`은 함수 모음의 기대값이다. Excel이 설치된 Windows에서 `verification/office-oracle/capture-xlsx-gallery.ps1 -Group split`을 실행하면 합성 문서를 독립 Excel 세션에서 읽기 전용으로 검증한다.
- [자동 테스트](../tests/xlsx/split-functions.test.mjs)는 인수, 오류, 잘못된 참조, 범위 보호와 재계산을 확인한다. [화면 테스트](../verification/xlsx/integer-functions.spec.mjs)는 키보드, 좁은 화면, 저장·재열기를 확인한다.
- 원식 지원 Excel의 자동 확장과 LET 미지원 구버전은 미검증이다. 구분자가 겹치거나 대소문자 변환으로 글자 수가 달라지는 문자, 제어 문자, 지역별 바이트 계산 및 문자 폭은 차이가 날 수 있다. 가나와 일부 유럽 문자의 한국어 Excel 보정은 문자열 상수에 적용한다.

참고 자료는 [TEXTBEFORE](https://support.microsoft.com/en-us/excel/functions/textbefore-function), [TEXTAFTER](https://support.microsoft.com/en-us/excel/functions/textafter-function), [TEXTSPLIT](https://support.microsoft.com/en-us/excel/functions/textsplit-function), [ARRAYTOTEXT](https://support.microsoft.com/en-us/excel/functions/arraytotext-function), [VALUETOTEXT](https://support.microsoft.com/en-us/excel/functions/valuetotext-function), [ASC](https://support.microsoft.com/en-us/excel/functions/asc-function), [DBCS](https://support.microsoft.com/en-us/excel/functions/dbcs-function), [UPPER](https://support.microsoft.com/en-us/excel/functions/upper-function), [LOWER](https://support.microsoft.com/en-us/excel/functions/lower-function), [FINDB 오류 안내](https://support.microsoft.com/en-us/excel/how-to-correct-a-value-error-in-find-findb-and-search-searchb-functions)다.
