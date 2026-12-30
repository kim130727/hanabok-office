# XLSX-501~510 동적 배열 함수

결과를 넣을 첫 셀을 선택하고 **수식 → 함수 모음 → 배열**에서 함수를 고른다. 인수만 입력한 뒤 결과 범위와 **첫 셀 수식 보기**를 확인하고 **수식 넣기**를 누른다. 예를 들어 A2부터 A4까지 3, 4, 5가 있을 때 D2에서 WRAPROWS에 `A2:A4,2,"-"`를 입력하면 D2:E3에 다음과 같이 표시된다.

| 행 | D | E |
| --- | --- | --- |
| 2 | 3 | 4 |
| 3 | 5 | - |

## 함수별 입력 예제

함수 이름은 Microsoft의 해당 함수 설명으로 연결된다.

| ID | 함수 | 인수 | 동작 |
| --- | --- | --- | --- |
| XLSX-501 | [TAKE](https://support.microsoft.com/en-us/excel/functions/take-function) | `A2:B4,-2` | 마지막 두 행을 가져온다. |
| XLSX-502 | [DROP](https://support.microsoft.com/en-us/excel/functions/drop-function) | `A2:B4,,1` | 첫 열을 제외한다. |
| XLSX-503 | [CHOOSECOLS](https://support.microsoft.com/en-us/excel/functions/choosecols-function) | `A2:B4,-1,1,-1` | 마지막 열, 첫 열, 마지막 열을 차례로 가져온다. |
| XLSX-504 | [CHOOSEROWS](https://support.microsoft.com/en-us/excel/functions/chooserows-function) | `A2:B4,1,-1` | 첫 행과 마지막 행을 가져온다. |
| XLSX-505 | [TOROW](https://support.microsoft.com/en-us/excel/functions/torow-function) | `A2:C4,1` | 빈 셀을 건너뛰며 행 순서로 읽어 한 행에 놓는다. |
| XLSX-506 | [TOCOL](https://support.microsoft.com/en-us/excel/functions/tocol-function) | `A2:C4,3,TRUE` | 빈 셀과 오류를 건너뛰며 열 순서로 읽어 한 열에 놓는다. |
| XLSX-507 | [WRAPROWS](https://support.microsoft.com/en-us/excel/functions/wraprows-function) | `A2:A4,2,"-"` | 두 칸씩 왼쪽부터 채우고 마지막 빈칸에는 -를 넣는다. |
| XLSX-508 | [WRAPCOLS](https://support.microsoft.com/en-us/excel/functions/wrapcols-function) | `A2:A4,2,"-"` | 두 칸씩 위에서부터 채우고 마지막 빈칸에는 -를 넣는다. |
| XLSX-509 | [EXPAND](https://support.microsoft.com/en-us/excel/functions/expand-function) | `A2:B3,3,3,0` | 3행 3열로 확장하고 새 칸은 0으로 채운다. |
| XLSX-510 | [VSTACK](https://support.microsoft.com/en-us/excel/functions/vstack-function) | `A2:B3,A4` | 두 범위를 아래로 붙이고 마지막 행의 부족한 열은 #N/A로 표시한다. |

- TAKE와 DROP은 뒤에서부터 셀 때 음수를 사용한다. 열만 지정할 때는 행 자리를 비운다. 크기 0과 결과 전체를 제거하는 입력은 거부한다.
- CHOOSECOLS와 CHOOSEROWS는 최대 32개의 번호를 받는다. 1은 첫 번째, -1은 마지막이다. 0과 범위를 벗어난 번호는 사용할 수 없다.
- TOROW와 TOCOL의 두 번째 인수는 0이면 모두 유지하고 1이면 빈 셀, 2이면 오류, 3이면 둘 다 제외한다. 세 번째 인수는 TRUE일 때 열부터 읽는다. 남는 값이 없으면 입력을 중단한다.
- WRAPROWS와 WRAPCOLS는 한 행 또는 한 열을 받는다. EXPAND는 원본보다 작게 지정할 수 없다. 채움 값에는 숫자, 큰따옴표로 감싼 문자열, 논리값, 같은 시트의 셀 주소를 쓸 수 있다. 생략하면 #N/A를 표시한다.
- VSTACK은 최대 32개 범위를 받는다. 입력 범위 하나당 1,024셀까지, 출력은 256행과 256열 이내에서 총 1,024셀까지 지원한다. 크기와 번호는 정수로 입력한다. 모든 함수에서 현재 시트의 A1 주소를 사용하며 외부 참조와 중첩 수식은 받지 않는다.

## 저장과 재계산

결과 범위는 **입력할 때 고정된다**. 원본 값과 채움 셀은 다시 계산된다. 예를 들어 TOCOL로 빈 셀을 제외한 뒤 값이 줄면 남은 칸에 #N/A가 표시되고, 늘면 기존 범위까지만 보인다. 크기를 바꾸려면 새 빈 범위에 다시 입력한다.

출력과 원본 또는 채움 셀이 겹치거나 결과가 시트 밖으로 나가면 쓰기를 중단한다. 첫 셀의 기존 내용은 사용자 확인 후 바꿀 수 있다. 나머지 결과 셀에 기존 내용이 있거나 선택 시점부터 문서 버전이 달라졌다면 전체 입력을 취소한다.

고정 버전의 Rust·WASM 엔진은 단일 배열 수식의 첫 값만 표시한다. 함수 모음은 각 위치의 값을 `INDEX`로 꺼내고 오류가 나면 `IFERROR`를 통해 원본 참조와 채움 규칙으로 계산한다. 빈 셀·오류 제외 시에는 `LET`, `SEQUENCE`, `AGGREGATE`로 남은 값의 위치를 찾는다. 전체 수식은 한 번의 `setFormulas` 편집으로 기록한다.

## 검증 범위

- [기준 예제](../verification/office-oracle/xlsx-array-baseline.json)에 배열 54개의 기대값 253개를 기록했다. [배열 검사](../tests/xlsx/array-functions.test.mjs)는 저장과 재열기 전후의 수식과 값, 오류, 원본 갱신과 출력 보호를 확인한다.
- 한국어 Excel 16.0.20729에서 10종의 원식을 INDEX로 감싼 결과는 모두 #NAME?였다. 이를 `originalExcel`에 별도로 기록했다. 같은 환경에서 호환 수식의 결과 253개가 예제별 기대값 및 WASM 결과와 일치했다. 새 Excel 버전의 자동 배열 확장 동작은 확인하지 않았다.
- [Excel 비교 스크립트](../verification/office-oracle/capture-xlsx-gallery.ps1)는 `-Group array`로 실행한다. [화면 검사](../verification/xlsx/integer-functions.spec.mjs)는 함수 선택, 제외 옵션, 360px 폭, 기존 내용 보호, 저장과 재열기를 확인한다.
