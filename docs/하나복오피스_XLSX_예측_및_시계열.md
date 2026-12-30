# XLSX-601~610 예측 및 시계열

편집할 통합 문서에서 결과의 왼쪽 위 셀을 고른 뒤 **수식 → 함수 모음 → 예측·시계열**을 연다. 화살표 키로 함수를 바꾸고 예시의 셀 주소를 현재 시트에 맞게 편집한다. 배열은 결과 범위와 첫 셀의 수식을 확인한 후 입력한다.

## 함수별 입력

함수 이름은 Microsoft의 해당 함수 설명으로 연결된다.

| ID | 함수 | 인수 예시 | 결과 |
| --- | --- | --- | --- |
| XLSX-601 | [TREND](https://support.microsoft.com/en-us/excel/functions/trend-function) | `A2:A4, B2:B4, B2:B4` | 선형 추세에 맞춰 y값을 예측합니다. |
| XLSX-602 | [GROWTH](https://support.microsoft.com/en-us/excel/functions/growth-function) | `A2:A4, B2:B4, 4` | 지수 성장 곡선으로 y값을 예측합니다. |
| XLSX-603 | [LINEST](https://support.microsoft.com/en-us/excel/functions/linest-function) | `A2:A4, B2:B4, TRUE, TRUE` | 선형 회귀 계수와 통계량을 구합니다. |
| XLSX-604 | [LOGEST](https://support.microsoft.com/en-us/excel/functions/logest-function) | `A2:A4, B2:B4` | 지수 회귀 계수와 통계량을 구합니다. |
| XLSX-605 | [FORECAST.ETS](https://support.microsoft.com/en-us/excel/functions/forecast-ets-function) | `4, A2:A4, B2:B4, 0` | 지수 평활법으로 미래 값을 예측합니다. |
| XLSX-606 | [FORECAST.ETS.CONFINT](https://support.microsoft.com/en-us/excel/functions/forecast-ets-confint-function) | `4, A2:A4, B2:B4, 95%, 0` | 예측 신뢰구간의 반폭을 구합니다. |
| XLSX-607 | [FORECAST.ETS.SEASONALITY](https://support.microsoft.com/en-us/excel/functions/forecast-ets-seasonality-function) | `A2:A9, B2:B9` | 시계열에서 반복되는 주기의 길이를 구합니다. |
| XLSX-608 | [FORECAST.ETS.STAT](https://support.microsoft.com/en-us/excel/functions/forecast-ets-stat-function) | `A2:A4, B2:B4, 8` | 예측 모형의 계수, 오차 또는 시간 간격을 구합니다. |
| XLSX-609 | [FREQUENCY](https://support.microsoft.com/en-us/excel/functions/frequency-function) | `A2:A4, B2:B4` | 구간별 도수와 마지막 상한을 넘는 개수를 구합니다. |
| XLSX-610 | [GAUSS](https://support.microsoft.com/en-us/excel/functions/gauss-function) | `1` | 표준정규분포에서 누적확률과 0.5의 차를 구합니다. |

## 회귀와 도수분포 배열

- 관측 y가 한 열이면 관측 x의 각 열을 독립 변수로 사용한다. 관측 y가 한 행이면 각 행이 독립 변수다. 최대 16개까지 받는다. 관측 x를 건너뛰려면 `TREND(A2:A4,,B2:B4)`처럼 쉼표를 두 번 쓴다.
- TREND와 GROWTH에서 새 x를 생략하면 관측 위치에 맞춘 값을 구한다. GROWTH와 LOGEST는 양수 y를 사용한다. 절편과 통계 옵션은 TRUE, FALSE, 1, 0으로 입력한다.
- LINEST와 LOGEST는 독립 변수 역순으로 계수를 배치하고 맨 끝에 상수 항을 둔다. 통계 옵션이 TRUE이면 5행을 쓴다. 다중 회귀의 통계 행에서 값이 없는 위치의 #N/A도 보존한다.
- FREQUENCY는 구간 상한 수보다 한 행을 더 쓴다. 예를 들어 데이터 3, 4, 5와 상한 1, 2, 3을 사용하면 차례로 0, 0, 1, 2가 나온다.
- 고정된 엔진에서 각 원소를 읽기 위해 `INDEX(TREND(A2:A4,B2:B4,B2:B4),3,1)`처럼 셀마다 수식을 기록한다. 참조 값은 재계산되며 출력 크기는 입력 시 고정된다. 범위 크기가 달라지면 기존 결과를 확인하고 다시 입력한다.
- 각 입력 범위는 최대 1,024셀이다. 결과는 256행, 256열 이내에서 총 1,024셀까지다. 입력과 겹치거나 시트를 벗어나면 쓰지 않는다. 첫 셀 교체에는 확인이 필요하며 나머지 결과 셀은 모두 비어 있어야 한다. 버전과 기존 셀을 확인해 한 번에 적용한다.

## 시계열 원식과 미리보기

**현재 WASM 셀은 FORECAST.ETS 계열 4종에 #NAME?을 표시한다.** 파일에는 원래 참조와 선택 인수가 있는 Excel 수식을 저장한다. Excel에서 열어 수식을 다시 계산한다. 로컬 근삿값은 함수 모음에서만 표시하며 파일에 복사하지 않는다.

값과 시간축은 같은 크기의 숫자 한 열 또는 한 행으로 지정한다. 예측할 시점에는 숫자 또는 셀을 쓴다. 날짜는 Excel 날짜 일련번호로 입력한다. 선택 인수는 중간 자리를 비워 건너뛸 수 있다.

- 주기 0은 계절성 제외, 1은 자동 탐지, 2 이상은 직접 지정이다. 미리보기에서는 첫 차분의 반복 정도로 주기를 찾는다. 직접 지정할 때는 두 주기 이상의 자료가 필요하다.
- 미리보기는 시간축을 정렬하고 같은 시점의 숫자를 집계한다. 1은 평균, 2와 3은 숫자 자료의 개수, 4는 최댓값, 5는 중앙값, 6은 최솟값, 7은 합계다. 빠진 시점은 보완 옵션 0이면 0, 1이면 선형 보간으로 채운다.
- 미리보기에는 서로 다른 시점이 3개 이상 필요하다. 가장 짧은 시차를 기본 간격으로 삼는다. 누락률이 30%를 넘거나 시점이 일정한 간격에 맞지 않으면 미리보기를 생략한다. 예측 시점은 마지막 관측 후 1~10,000단계다.
- 로컬 모델은 가법 오차·추세·계절 성분을 사용한다. 제한된 계수 후보 중 한 단계 예측 오차 제곱합이 가장 작은 조합을 고른다. 신뢰구간 반폭은 정규분포 근사와 예측 단계별 오차 분산으로 계산한다. 통계 번호 1~3은 평활 계수, 4~7은 MASE, SMAPE, MAE, RMSE, 8은 시간 간격이다. 계수 최적화, 주기 탐지와 오차 추정 방식이 Excel과 달라 결과에 차이가 생길 수 있다.

## 검증 범위

한국어 Excel 16.0.20729에서 합성 자료의 원식과 함수 모음 수식 388건을 재계산했다. 회귀·도수분포 배열 원소와 GAUSS 347건은 Rust·WASM 저장 전후에 숫자 상대 오차 1e-12 이내 또는 동일 오류였다. ETS 41건은 Excel 실측과 WASM의 #NAME?을 구분해 기록했다. 이 비교에는 로컬 근삿값의 Excel 일치 보증이 포함되지 않는다.

- [Excel 실측값](../verification/office-oracle/xlsx-forecast-baseline.json)과 [재현용 통합 문서 생성 코드](../verification/office-oracle/xlsx-forecast-cases.mjs)
- [배열과 시계열 단위 테스트](../tests/xlsx/forecast-functions.test.mjs)와 [화면 검증](../verification/xlsx/integer-functions.spec.mjs)
