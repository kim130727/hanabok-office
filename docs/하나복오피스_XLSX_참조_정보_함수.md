# XLSX-491~500 참조 정보 함수

결과 셀을 선택하고 **수식 → 함수 모음 → 참조 정보**를 연다. 인수 입력란에는 괄호 안의 내용만 쓴다. 예를 들어 행 3, 열 2로 고정된 주소를 만들려면 ADDRESS에서 `3, 2, 1, TRUE`를 입력한다. 결과는 주소 문자열 `$B$3`이다.

| ID | 함수 | 입력 예시 | 결과 |
| --- | --- | --- | --- |
| 491 | ADDRESS | `2, 3, 4, FALSE, "서울 지점"` | `'서울 지점'!R[2]C[3]` |
| 492 | AREAS | `A1:B3, D1:D3` | 2개 영역 |
| 493 | COLUMN | 생략 | 수식을 넣은 열의 번호 |
| 494 | COLUMNS | `B2:E4` | 4개 열 |
| 495 | ROW | 생략 | 수식을 넣은 행의 번호 |
| 496 | ROWS | `B2:E4` | 3개 행 |
| 497 | SHEET | `"다음 시트"` | 해당 시트의 순번 |
| 498 | SHEETS | `'1월:3월'!A1` | 두 시트 사이의 시트 수에 양 끝을 포함한 값 |
| 499 | FORMULATEXT | `A1` | A1의 수식이 `=1+2`이면 등호를 포함한 문자열 `=1+2` |
| 500 | HYPERLINK | `"#A1", "첫 셀로 이동"` | 첫 셀로 이동 |

## 입력과 저장

- ADDRESS의 고정 방식은 1이 행·열, 2가 행, 3이 열, 4가 상대 주소다. 네 번째 인수를 생략하거나 TRUE로 두면 A1 주소, FALSE면 R1C1 주소다. 다섯 번째 인수에는 시트 이름을 쓴다. 셀 주소처럼 보이는 시트 이름과 빈 이름은 문자열 상수에 한해 따옴표를 보정한다.
- AREAS는 1~32개 참조를 받는다. 여러 영역은 `AREAS((A1:B3,D1:D3))`처럼 저장한다. ROW와 COLUMN은 범위의 첫 행·열을 반환한다. ROWS와 COLUMNS는 연속 범위의 크기를 센다.
- 공백이나 쉼표가 있는 시트 이름은 작은따옴표로 묶고, 이름에 들어 있는 작은따옴표는 두 번 쓴다. 예를 들어 `'O''Brien'!A1`로 참조한다. SHEET는 생략 시 현재 시트 순번, SHEETS는 생략 시 숨겨진 시트를 포함한 전체 시트 수를 구한다.
- WASM 0.6.1에서 여러 시트 사이를 지정한 SHEETS 원식은 구문 분석 오류 또는 #REF!이 발생했다. 함수 모음에서 시트 구간을 지정하면 `ABS(SHEET('3월'!A1)-SHEET('1월'!A1))+1`처럼 양 끝의 순번을 참조하는 수식으로 저장한다. 기존 문서에 들어 있던 수식은 일괄 변경하지 않는다.
- FORMULATEXT는 범위의 첫 셀이 수식이 아니면 #N/A를 반환한다. 외부 통합 문서, 이름 범위, 임의의 중첩 수식은 함수 모음 입력 범위에서 제외한다.
- HYPERLINK는 큰따옴표로 묶은 HTTPS 주소 또는 `#A1`, `#'다음 시트'!A1` 같은 문서 내부 위치를 받는다. 파일 경로, 사용자 정보가 포함된 URL, 주소를 동적으로 바꾸는 셀 참조는 거부한다. 표시 값에는 셀 참조를 쓸 수 있다. 링크 대상 접속과 실제 페이지 이동은 검증하지 않았다.

## 검증

한국어 Windows Excel 16.0.20729에서 Math, 두번째(숨김), 다음 시트로 구성한 합성 문서를 재계산했다. [187개 사례](../verification/office-oracle/xlsx-reference-baseline.json)에 대해 원식과 갤러리 수식의 결과를 대조한다. 원식이 F열, 갤러리가 G열에 있어 COLUMN()만 각각 6과 7을 기대한다. 원식 위치는 `originalExcel`, 갤러리 위치는 `excel`로 구분했다. 나머지 사례는 같은 결과를 사용한다.

- [기능 테스트](../tests/xlsx/reference-functions.test.mjs)는 허용된 참조와 링크 주소, 오류, 숨김 시트, 원본 수식 변경 후 재계산 및 WASM 저장·재열기를 다룬다.
- [화면 테스트](../verification/xlsx/integer-functions.spec.mjs)는 키보드 이동, 360px 폭, 시트 구간과 링크 표시 값, 다운로드 후 재열기를 다룬다.
- Windows에서 `verification/office-oracle/capture-xlsx-gallery.ps1 -Group reference`로 독립 Excel 세션에 합성 문서를 읽기 전용으로 열어 대조한다.

Microsoft 함수별 참고 문서는 [ADDRESS](https://support.microsoft.com/en-us/excel/functions/address-function), [AREAS](https://support.microsoft.com/en-us/excel/functions/areas-function), [COLUMN](https://support.microsoft.com/en-us/excel/functions/column-function), [COLUMNS](https://support.microsoft.com/en-us/excel/functions/columns-function), [ROW](https://support.microsoft.com/en-us/excel/functions/row-function), [ROWS](https://support.microsoft.com/en-us/excel/functions/rows-function), [SHEET](https://support.microsoft.com/en-us/excel/functions/sheet-function), [SHEETS](https://support.microsoft.com/en-us/excel/functions/sheets-function), [FORMULATEXT](https://support.microsoft.com/en-us/excel/functions/formulatext-function), [HYPERLINK](https://support.microsoft.com/en-us/excel/functions/hyperlink-function)이다.
