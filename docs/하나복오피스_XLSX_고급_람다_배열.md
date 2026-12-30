# XLSX-511~520 고급 람다 배열

결과의 왼쪽 위 셀을 선택하고 **수식 → 함수 모음 → 람다**를 연다. 함수를 선택한 뒤 인수를 입력하면 결과 범위와 첫 셀 수식을 확인할 수 있다. 방향키로 함수를 이동하고 **수식 넣기**로 결과를 기록한다.

## 입력 예제

아래 표에서 A열과 B열은 원본이다. D2를 선택하고 SCAN에 `0,A2:B4,LAMBDA(a,x,a+x)`를 입력하면 D2:E4에 표시된 결과를 얻는다. 왼쪽에서 오른쪽으로 한 행씩 읽으며 앞선 합을 다음 행으로 이어 간다.

| 행 | A | B | D | E |
| --- | --- | --- | --- | --- |
| 2 | 3 | 1 | 3 | 4 |
| 3 | 4 | 2 | 8 | 10 |
| 4 | 5 | 3 | 15 | 18 |

같은 원본을 사용하는 예제다. 함수 이름은 Microsoft의 함수 설명으로 연결된다.

| 기능 | 함수 | 인수 | 결과 |
| --- | --- | --- | --- |
| XLSX-511 | [HSTACK](https://support.microsoft.com/en-us/excel/functions/hstack-function) | `A2:A4,B2:B3` | 두 열을 가로로 붙인다. 마지막 행의 두 번째 칸은 #N/A다. |
| XLSX-512 | [MAP](https://support.microsoft.com/en-us/excel/functions/map-function) | `A2:A4,B2:B4,LAMBDA(x,y,x+y)` | 같은 위치의 값을 더해 4, 6, 8을 한 열에 표시한다. |
| XLSX-513 | [REDUCE](https://support.microsoft.com/en-us/excel/functions/reduce-function) | `0,A2:B4,LAMBDA(a,x,a+x)` | 0부터 시작해 모든 값을 더한 18을 반환한다. |
| XLSX-514 | [SCAN](https://support.microsoft.com/en-us/excel/functions/scan-function) | `0,A2:B4,LAMBDA(a,x,a+x)` | 각 칸까지의 합을 3행 2열에 표시한다. |
| XLSX-515 | [BYROW](https://support.microsoft.com/en-us/excel/functions/byrow-function) | `A2:B4,LAMBDA(x,SUM(x))` | 행별 합인 4, 6, 8을 한 열에 표시한다. |
| XLSX-516 | [BYCOL](https://support.microsoft.com/en-us/excel/functions/bycol-function) | `A2:B4,LAMBDA(x,MAX(x))` | 열별 최댓값인 5, 3을 한 행에 표시한다. |
| XLSX-517 | [MAKEARRAY](https://support.microsoft.com/en-us/excel/functions/makearray-function) | `3,2,LAMBDA(i,j,i*j)` | 1부터 시작하는 행 번호와 열 번호를 곱한다. |
| XLSX-518 | [ISOMITTED](https://support.microsoft.com/en-us/excel/functions/isomitted-function) | `A2,` | 두 번째 인수를 생략했으므로 TRUE다. 0이나 빈 셀 주소를 주면 FALSE다. |
| XLSX-519 | [LAMBDA](https://support.microsoft.com/en-us/excel/functions/lambda-function) | `5,*` | 5의 팩토리얼인 120을 반환한다. 5,+는 1부터 5까지 더한 15다. |
| XLSX-520 | [LET](https://support.microsoft.com/en-us/excel/functions/let-function) | `x,A2,x+1,x*2` | 바깥 x가 3일 때 안쪽 x는 4다. 4에 2를 곱한 뒤 바깥 값 3을 더해 11을 반환한다. |

## 입력 범위와 제한

- 현재 시트의 A1 주소를 사용한다. HSTACK은 최대 32개 범위, MAP은 크기가 같은 최대 8개 범위를 받는다. 입력 범위 하나는 최대 1,024셀이다. 출력은 최대 256행, 256열 이내에서 총 1,024셀까지다.
- MAP은 범위마다 한 개의 매개변수가 필요하다. REDUCE와 SCAN은 초깃값과 최대 64셀의 범위를 받으며 첫 매개변수는 누적값, 두 번째는 현재 값이다. MAKEARRAY는 양의 정수로 크기를 지정한다.
- 매개변수는 영문 1~24자이며 대소문자를 구별하지 않는다. R, C, TRUE, FALSE와 중복 이름은 사용할 수 없다. 람다 안에서 숫자와 매개변수, 산술·비교 연산, 괄호, ABS, INT, ROUND, MOD, IF, MIN, MAX를 사용할 수 있다. MIN과 MAX는 인수 두 개를 받는다. 셀 참조는 람다 바깥의 인수로 전달한다.
- BYROW와 BYCOL은 행이나 열을 하나의 값으로 집계한다. SUM, MAX, MIN, AVERAGE, COUNT, COUNTA, PRODUCT, SUMSQ를 지원한다.
- ISOMITTED는 두 번째 인수의 생략 여부를 검사한다. 빈 문자열 `""`과 생략을 구분한다. 재귀 LAMBDA는 0~32의 정수에 대해 팩토리얼과 누적 합을 제공한다. 참조값이 상한을 넘으면 #N/A를 표시하고 유효한 값으로 바꾸면 다시 계산한다.
- LET은 `LET(x,A2,LET(x,x+1,x*2)+x)` 형태로 만든다. 안쪽 값을 구할 때 바깥 x를 읽고, 안쪽 계산에서는 새 x를 사용한다. 사용자 정의 함수 등록이나 임의의 재귀식은 지원하지 않는다.

## 저장과 검증

결과 범위는 입력할 때 고정된다. 원본과 겹치거나 첫 셀 외에 기존 내용이 있으면 전체 입력을 중단한다. 첫 셀의 내용은 확인 후 교체할 수 있다. 입력 시점에 문서 버전과 셀 내용을 다시 확인하고 한 번의 편집으로 기록한다.

- Rust·WASM 엔진에서 배열 결과의 각 값을 INDEX로 조회한다. LET에 담은 람다 호출은 이 엔진에서 #NAME?가 발생해 생략 여부와 재귀 계산에는 호환식을 함께 저장한다. 재귀 인수 검사는 호출에 전달하기 전에 수행한다.
- 한국어 Excel 16.0.20729에서 중첩 LET 원식은 지원됐다. 나머지 9종의 원식은 #NAME?를 반환했다. 해당 함수에는 IFERROR로 원식과 호환 계산을 함께 기록한다. 누적 계산은 중간 결과를 LET 이름에 한 번씩 저장한다.
- [기준 예제 55개](../verification/office-oracle/xlsx-lambda-baseline.json)의 결과 145개를 [WASM 저장 전후](../tests/xlsx/lambda-functions.test.mjs)와 [Excel 비교](../verification/office-oracle/capture-xlsx-gallery.ps1)에서 대조했다. Excel 비교는 `-Group lambda`로 실행한다. 원식과 호환식의 결과를 구분하고 수식에 Excel이 표시한 암시적 교차 기호와 매개변수 접두사를 정규화한다.
- [화면 검사](../verification/xlsx/integer-functions.spec.mjs)는 키보드, 360px 폭, 인수 오류, 기존 셀 보호 및 저장 후 재열기를 확인한다. 최신 Excel의 원식 계산과 자동 확장, Windows 설치판은 미확인이다.
