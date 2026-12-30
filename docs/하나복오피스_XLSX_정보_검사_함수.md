# XLSX-521~530 정보 검사 함수

결과 셀을 선택한 뒤 **수식 → 함수 모음 → 정보 검사**에서 함수를 고른다. 인수만 입력하고 미리보기 수식을 확인한 뒤 **수식 넣기**를 누른다. 예를 들어 D2에 `=1/0`이 있다면 다른 셀에서 ERROR.TYPE에 `D2`를 입력해 오류 코드 2를 얻을 수 있다. ISFORMULA에 같은 주소를 넣으면 계산 결과가 오류여도 TRUE가 표시된다.

## 함수별 예제

A2에는 숫자 3, C2에는 논리값 TRUE, D2에는 수식 `=1/0`이 있고 E2는 비어 있다고 가정한다. 각 함수 이름은 Microsoft의 함수 설명으로 연결된다.

| 기능 | 함수 | 입력 인수 | 결과 |
| --- | --- | --- | --- |
| XLSX-521 | [CELL](https://support.microsoft.com/en-us/excel/functions/cell-function) | `"address", A2` | $A$2 |
| XLSX-522 | [INFO](https://support.microsoft.com/en-us/excel/functions/info-function) | `"recalc"` | 한국어 Excel에서는 자동, WASM에서는 Automatic |
| XLSX-523 | [ERROR.TYPE](https://support.microsoft.com/en-us/excel/functions/error-type-function) | `D2` | 2 |
| XLSX-524 | [ISFORMULA](https://support.microsoft.com/en-us/excel/functions/isformula-function) | `D2` | TRUE |
| XLSX-525 | [ISREF](https://support.microsoft.com/en-us/excel/functions/is-functions) | `"A2"` | FALSE. 큰따옴표를 빼면 TRUE |
| XLSX-526 | [ISEVEN](https://support.microsoft.com/en-us/excel/functions/iseven-function) | `-2.8` | TRUE |
| XLSX-527 | [ISODD](https://support.microsoft.com/en-us/excel/functions/isodd-function) | `C2` | #VALUE! |
| XLSX-528 | [ISNONTEXT](https://support.microsoft.com/en-us/excel/functions/is-functions) | `E2` | TRUE |
| XLSX-529 | [ISLOGICAL](https://support.microsoft.com/en-us/excel/functions/is-functions) | `C2` | TRUE |
| XLSX-530 | [ISNUMBER](https://support.microsoft.com/en-us/excel/functions/is-functions) | `D2` | FALSE |

## 참조와 값

- 현재 통합 문서의 A1 주소를 받는다. 다른 시트는 `'월별 집계'!A2`처럼 표시한다. CELL과 ISREF는 범위도 받는다. ISFORMULA는 셀 한 개를 지정한다. 외부 통합 문서, 임의의 중첩 식, 결과 셀을 포함한 참조는 거부한다.
- 텍스트는 큰따옴표로 묶는다. `"TRUE"`와 `"3"`은 텍스트다. 빈 셀과 빈 문자열도 구분한다. ISNONTEXT는 빈 셀에 TRUE, 빈 문자열에 FALSE를 반환한다.
- ERROR.TYPE에는 현재 셀에 표시된 오류를 참조하거나 아래 표의 오류를 직접 넣을 수 있다. 오류가 없는 입력은 #N/A다. 오류 모양의 문자열 `"#N/A"`와 오류 `#N/A`는 다르다.

| 입력 | #NULL! | #DIV/0! | #VALUE! | #REF! | #NAME? | #NUM! | #N/A |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 오류 코드 | 1 | 2 | 3 | 4 | 5 | 6 | 7 |

- ISEVEN과 ISODD는 소수 부분을 버리고 빈 셀은 0으로 계산한다. 고정 버전의 WASM에서 논리값이 1이나 0으로 변환되므로 논리값과 셀 참조에는 ISLOGICAL 검사를 추가한다. 예를 들어 `=IF(ISLOGICAL(C2),#VALUE!,ISODD(C2))`로 저장하면 원본이 숫자에서 논리값으로 변경될 때도 한국어 Excel과 같은 오류가 표시된다.

## 지원하는 정보와 제한

CELL에는 정보 종류와 참조를 함께 넣는다. 범위의 왼쪽 위 셀을 검사한다.

| 정보 종류 | 의미 |
| --- | --- |
| address, row, col | 절대 주소, 행 번호, 열 번호 |
| contents, type | 셀 내용과 유형. b는 빈 셀, l은 텍스트, v는 그 밖의 값 |
| format, color, parentheses | 표시 형식 코드, 음수의 색상 및 괄호 여부 |
| prefix, protect | 텍스트 정렬에 따른 접두사, 잠금 여부 |

WASM에서 width를 계산하면 #VALUE!가 발생해 입력에서 제외했다. filename과 참조 생략도 지원하지 않는다. 서식 관련 항목은 기본 서식 예제로 확인했다. 사용자 지정 표시 형식 전체와 서식만 변경한 뒤의 갱신은 미확인이다.

INFO는 recalc(계산 모드), numfile(열린 시트 수), origin(표시 시작 위치)을 지원한다. 실행 환경과 언어에 따라 결과가 달라질 수 있다. 파일 경로와 시스템 식별 정보는 받지 않는다. 검증 환경은 자동 계산, 통합 문서 하나와 시트 하나, 시작 셀 A1이다.

## 검증

- [131개 기준 예제](../verification/office-oracle/xlsx-information-baseline.json)를 [비교 스크립트](../verification/office-oracle/capture-xlsx-gallery.ps1)의 `-Group information`으로 검사했다. 한국어 Excel 16.0.20729에서 원식과 함수 모음 수식을 모두 재계산했다. 계산 모드의 언어별 표기 1건은 각각의 기대 문자열로 검증했다.
- [자동 테스트](../tests/xlsx/information-functions.test.mjs)에서 Rust·WASM 저장 전후의 수식과 결과, 원본 셀을 변경할 때의 재계산, 기존 내용 교체 확인과 버전 검사를 확인한다. [화면 검사](../verification/xlsx/integer-functions.spec.mjs)는 키보드 선택, 좁은 폭, 오류 코드와 논리값의 저장 및 재열기를 다룬다.
