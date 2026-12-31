# XLSX-731~740 레거시 집계 함수 호환

수식 탭의 **함수 모음 → 레거시 집계**에서 선택한다. 함수 이름 아래에 표시되는 대응 함수는 같은 계산을 새 문서에서 수행할 때 참고할 수 있다. 아래 레거시 함수명은 Microsoft의 함수 설명으로 연결된다.

| 기능 | 레거시 함수 | 현대 함수 | 결과 | 비교 건수 |
| --- | --- | --- | --- | ---: |
| XLSX-731 | [STDEV](https://support.microsoft.com/en-us/excel/functions/stdev-function) | STDEV.S | 표본의 표준편차를 구합니다. | 47 |
| XLSX-732 | [STDEVP](https://support.microsoft.com/en-us/excel/functions/stdevp-function) | STDEV.P | 모집단의 표준편차를 구합니다. | 47 |
| XLSX-733 | [VAR](https://support.microsoft.com/en-us/excel/functions/var-function) | VAR.S | 표본의 분산을 구합니다. | 47 |
| XLSX-734 | [VARP](https://support.microsoft.com/en-us/excel/functions/varp-function) | VAR.P | 모집단의 분산을 구합니다. | 47 |
| XLSX-735 | [RANK](https://support.microsoft.com/en-us/excel/functions/rank-function) | RANK.EQ | 같은 값에 가장 높은 순위를 부여합니다. | 666 |
| XLSX-736 | [PERCENTILE](https://support.microsoft.com/en-us/excel/functions/percentile-function) | PERCENTILE.INC | 최솟값과 최댓값을 포함해 백분위수를 구합니다. | 214 |
| XLSX-737 | [PERCENTRANK](https://support.microsoft.com/en-us/excel/functions/percentrank-function) | PERCENTRANK.INC | 최솟값과 최댓값을 포함해 상대 순위를 구합니다. | 430 |
| XLSX-738 | [QUARTILE](https://support.microsoft.com/en-us/excel/functions/quartile-function) | QUARTILE.INC | 최솟값과 최댓값을 포함해 사분위수를 구합니다. | 238 |
| XLSX-739 | [MODE](https://support.microsoft.com/en-us/excel/functions/mode-function) | MODE.SNGL | 가장 자주 나오는 숫자 하나를 구합니다. | 47 |
| XLSX-740 | [FORECAST](https://support.microsoft.com/en-us/excel/functions/forecast-and-forecast-linear-functions) | FORECAST.LINEAR | 회귀 직선에서 새 x에 해당하는 y를 예측합니다. | 117 |

## 입력 예시

A2:A4에 3, 4, 5를 입력하고 B2:B4에 1, 2, 3을 입력한다.

- `STDEV(A2:A4)`와 `VAR(A2:A4)`는 각각 표본의 표준편차와 분산으로 1을 반환한다. `VARP(A2:A4)`의 모집단 분산은 2/3이고 `STDEVP(A2:A4)`는 그 제곱근이다.
- `RANK(4,A2:A4)`는 내림차순으로 2를 반환한다. 동점에는 같은 순위가 주어지고 그만큼 다음 순위를 건너뛴다.
- `PERCENTILE(A2:A4,25%)`와 `QUARTILE(A2:A4,1)`의 결과는 3.5다. `PERCENTRANK(A2:A4,4)`는 0.5다. 상대 순위는 자릿수를 생략하면 기본값 3을 사용한다.
- `MODE(A2:A4)`는 반복되는 수가 없어 `#N/A`다. A4를 4로 바꾸면 4로 갱신된다.
- A4를 5로 되돌린 뒤 `FORECAST(4,A2:A4,B2:B4)`를 입력하면 새 x값 4에 대한 예측값 6을 얻는다. 관측값은 y 범위, x 범위 순서다.

## 호환성 처리

갤러리에서 삽입하는 수식은 레거시 함수 이름을 유지한다. 일부 수식은 Excel의 오류 처리 순서에 맞추기 위해 IF 등으로 감싼다. 원본 파일에 이미 들어 있는 수식은 일괄 변환하지 않는다.

- RANK는 순위를 구할 값과 정렬 방향을 먼저 확인하고, 원본 범위의 오류를 전달한다. 정렬 방향으로 입력한 텍스트는 숫자처럼 보여도 `#VALUE!`를 반환한다.
- PERCENTRANK는 숫자가 없거나 대상 값이 범위를 벗어나면 `#N/A`를 반환한다. 숫자가 하나뿐이고 그 값과 일치하면 1을 반환한다.
- PERCENTILE과 QUARTILE은 숫자 인수의 변환 오류를 먼저 처리한다. QUARTILE은 음수 소수도 `#NUM!`으로 처리한다.
- MODE는 기준 Excel에서 제외되는 텍스트와 논리값 상수를 삽입 시 생략한다. 모두 제외되면 `MODE(NA())`로 저장한다. 셀 참조는 입력 순서대로 유지해 값이 바뀌면 다시 계산한다.

## 검증과 제한

- [합성 통합 문서](../verification/office-oracle/xlsx-aggregate-cases.mjs)의 F열은 레거시 원식, G열은 갤러리 수식, H열은 현대 함수다. `verification/office-oracle/capture-xlsx-gallery.ps1 -Group aggregate`로 한국어 Excel 16.0.20729에서 세 열을 재계산하고 [기준값](../verification/office-oracle/xlsx-aggregate-baseline.json)과 비교했다.
- 총 1,900건 중 WASM 원식에서 차이가 난 항목은 RANK 65건, PERCENTILE 3건, PERCENTRANK 78건, QUARTILE 17건, MODE 15건이다. 보정 후 갤러리 계산값은 WASM 저장 전후와 Excel 재계산에서 모두 기준값과 일치했다. 숫자 상대 허용 오차는 1e-12이며 오류 코드는 정확하게 대조했다.
- [단위 테스트](../tests/xlsx/aggregate-functions.test.mjs)는 동점, 빈 범위, 오류 우선순위, 원본 값 변경, 덮어쓰기 보호와 재열기를 확인한다. [화면 테스트](../verification/xlsx/integer-functions.spec.mjs)는 키보드 탐색, 좁은 화면, 수식 이름·결과·서식 저장을 확인한다.
- 실제 Windows 설치판과 다른 Excel 빌드는 미확인이다. 레거시 함수의 최초 출시 버전까지 호환된다는 의미는 아니다.
