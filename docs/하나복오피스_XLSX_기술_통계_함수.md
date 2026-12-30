# XLSX-531~540 기술 통계 함수

결과를 넣을 셀을 선택한 뒤 **수식 → 함수 모음 → 기술 통계**를 연다. 원하는 함수를 고르고 인수만 입력한다. 미리보기에서 수식을 확인한 뒤 **수식 넣기**를 누른다. 기존 내용이 있는 셀은 교체 여부를 확인한다.

## 표본과 모집단을 구분하는 예제

A2:A5에 숫자 1, 2, 3, 9를 입력한다. 네 값이 전체 집단에서 뽑은 표본이면 SKEW를 선택하고, 네 값 자체가 조사 대상 전체라면 SKEW.P를 선택한다. 같은 숫자를 사용해도 표본 크기를 반영한 보정 때문에 두 왜도가 달라진다.

B2:B5에는 숫자 3, 텍스트 x, 논리값 TRUE와 FALSE를 차례로 입력한다. 아래 결과는 이 두 범위를 사용하며, 함수 이름은 Microsoft의 함수 설명으로 연결된다.

| 기능 | 함수 | 입력 인수 | 결과 |
| --- | --- | --- | --- |
| XLSX-531 | [AVEDEV](https://support.microsoft.com/en-us/excel/functions/avedev-function) | `A2:A5` | 평균에서 각 값까지의 거리의 평균은 2.625다. |
| XLSX-532 | [AVERAGEA](https://support.microsoft.com/en-us/excel/functions/averagea-function) | `B2:B5` | 텍스트와 FALSE는 0, TRUE는 1이므로 평균은 1이다. |
| XLSX-533 | [DEVSQ](https://support.microsoft.com/en-us/excel/functions/devsq-function) | `A2:A5` | 편차 제곱의 합은 38.75다. |
| XLSX-534 | [GEOMEAN](https://support.microsoft.com/en-us/excel/functions/geomean-function) | `1,3,9,27,81` | 기하평균은 9다. |
| XLSX-535 | [HARMEAN](https://support.microsoft.com/en-us/excel/functions/harmean-function) | `A2:A5` | 조화평균은 약 2.057143이다. |
| XLSX-536 | [TRIMMEAN](https://support.microsoft.com/en-us/excel/functions/trimmean-function) | `A2:A5,50%` | 1과 9를 제외한 2와 3의 평균은 2.5다. |
| XLSX-537 | [KURT](https://support.microsoft.com/en-us/excel/functions/kurt-function) | `A2:A5` | 표본 초과 첨도는 약 3.014360이다. |
| XLSX-538 | [SKEW](https://support.microsoft.com/en-us/excel/functions/skew-function) | `A2:A5` | 표본 왜도는 약 1.696387이다. |
| XLSX-539 | [SKEW.P](https://support.microsoft.com/en-us/excel/functions/skew-p-function) | `A2:A5` | 모집단 왜도는 약 0.979409다. |
| XLSX-540 | [STANDARDIZE](https://support.microsoft.com/en-us/excel/functions/standardize-function) | `9,3.75,2.5` | 평균보다 표준편차의 2.1배만큼 크다. |

## 범위와 오류 처리

- TRIMMEAN과 STANDARDIZE를 제외한 8종은 쉼표로 구분한 인수 1~255개를 받는다. 여러 셀이나 범위를 함께 지정할 수 있다. 현재 시트의 A1 주소를 사용한다. 외부 참조, 중첩 수식과 결과 셀을 포함하는 입력은 거부한다.
- 참조 범위에서 빈 셀은 제외한다. AVERAGEA는 텍스트와 논리값을 계산에 포함한다. 그 외 평균·편차·첨도·왜도 함수는 범위 안의 텍스트와 논리값을 제외한다. 인수로 직접 입력한 논리값이나 따옴표로 묶은 숫자는 참조할 때와 다르게 계산될 수 있다.
- GEOMEAN과 HARMEAN은 숫자에 0이나 음수가 있으면 #NUM!을 반환한다. 숫자가 없는 참조에서 한국어 Excel 16.0.20729의 HARMEAN은 #N/A, 고정 버전 WASM은 #NUM!을 반환했다. 함수 모음은 참조로만 구성된 경우 COUNT와 SUM으로 숫자와 오류를 확인한다. 숫자가 없고 오류도 없을 때 #N/A를 표시한다. 원본 오류나 숫자가 있으면 HARMEAN을 계산한다.
- TRIMMEAN은 범위와 제외 비율을 받는다. 비율은 `0.3`, `30%` 또는 단일 셀로 지정한다. 값이 10개일 때 30%는 3개에 해당한다. 제외할 총개수를 짝수인 2로 내리므로 최솟값 하나와 최댓값 하나를 제외한다. 검증한 Excel에서 음수 비율과 100%는 #NUM!이었다.
- KURT는 숫자 4개 이상, SKEW와 SKEW.P는 3개 이상이 필요하다. 수가 부족하거나 표준편차가 0이면 #DIV/0!이다.
- STANDARDIZE는 관측값, 평균, 표준편차 순서로 각 인수에 단일 값 또는 셀 주소를 받는다. 표준편차가 0 이하면 #NUM!을 표시한다.

## 검증

[Excel 실측값 354건](../verification/office-oracle/xlsx-statistics-baseline.json)은 기본 숫자, 비대칭 데이터, 숫자 모양의 텍스트, 논리값, 빈 셀, 원본 오류, 작은 표본과 동일한 값의 반복을 포함한다. [비교 스크립트](../verification/office-oracle/capture-xlsx-gallery.ps1)를 `-Group statistics`로 실행하면 원식과 함수 모음 수식을 별도로 대조한다.

[자동 테스트](../tests/xlsx/statistics-functions.test.mjs)는 Rust·WASM에서 저장 전후의 수식과 결과를 확인한다. 오류 문자열은 일치해야 하고 수치는 기준값 절댓값의 10⁻¹² 이내로 비교한다. 기준이 0이면 결과도 0이어야 한다. [화면 검사](../verification/xlsx/integer-functions.spec.mjs)는 키보드 선택, 360px 폭, 백분율 입력, 서식 및 두 왜도의 저장과 재열기를 확인한다.
