# XLSX-591~600 상관 및 회귀 함수

**수식 → 함수 모음 → 상관·회귀**에서 함수를 고른다. 예를 들어 A2:A4에 관측 y값 3, 4, 5가 있고 B2:B4에 관측 x값 1, 2, 3이 있다면 **FORECAST.LINEAR**에 `4, A2:A4, B2:B4`를 입력한다. 이때 기울기는 1, 절편은 2이므로 x가 4일 때 예측값은 6이다.

## 함수와 인수

함수 이름의 링크는 Microsoft Excel 도움말로 연결된다. 각 범위는 같은 시트의 셀 주소를 사용한다.

| 기능 | 함수 | 인수 순서 | 입력 예시 |
| --- | --- | --- | --- |
| XLSX-591 | [CONFIDENCE.T](https://support.microsoft.com/en-us/excel/functions/confidence-t-function) | 유의수준, 표본 표준편차, 표본 크기 | `5%, 2, 10` |
| XLSX-592 | [CORREL](https://support.microsoft.com/en-us/excel/functions/correl-function) | 첫째 범위, 둘째 범위 | `A2:A4, B2:B4` |
| XLSX-593 | [PEARSON](https://support.microsoft.com/en-gb/excel/functions/pearson-function) | 첫째 범위, 둘째 범위 | `A2:A4, B2:B4` |
| XLSX-594 | [COVARIANCE.P](https://support.microsoft.com/en-us/excel/functions/covariance-p-function) | 첫째 범위, 둘째 범위 | `A2:A4, B2:B4` |
| XLSX-595 | [COVARIANCE.S](https://support.microsoft.com/en-us/excel/functions/covariance-s-function) | 첫째 범위, 둘째 범위 | `A2:A4, B2:B4` |
| XLSX-596 | [RSQ](https://support.microsoft.com/en-us/excel/functions/rsq-function) | 관측 y 범위, 관측 x 범위 | `A2:A4, B2:B4` |
| XLSX-597 | [SLOPE](https://support.microsoft.com/en-us/excel/functions/slope-function) | 관측 y 범위, 관측 x 범위 | `A2:A4, B2:B4` |
| XLSX-598 | [INTERCEPT](https://support.microsoft.com/en-us/excel/functions/intercept-function) | 관측 y 범위, 관측 x 범위 | `A2:A4, B2:B4` |
| XLSX-599 | [STEYX](https://support.microsoft.com/en-us/excel/functions/steyx-function) | 관측 y 범위, 관측 x 범위 | `A2:A4, B2:B4` |
| XLSX-600 | [FORECAST.LINEAR](https://support.microsoft.com/en-us/excel/functions/forecast-and-forecast-linear-functions) | 새 x값, 관측 y 범위, 관측 x 범위 | `4, A2:A4, B2:B4` |

## 표본과 범위 선택

- **CONFIDENCE.T**는 평균의 신뢰구간 반폭을 구한다. 95% 신뢰구간에는 유의수준 5%를 넣는다. 표본 크기가 1이면 `#DIV/0!`이 표시된다.
- **CORREL**과 **PEARSON**은 선형 상관계수를, **RSQ**는 그 제곱을 구한다. 한쪽 값이 모두 같으면 상관계수를 구할 수 없다.
- **COVARIANCE.P**는 숫자 쌍의 개수로 나누고 **COVARIANCE.S**는 그 개수에서 1을 뺀 값으로 나눈다. 위 예시의 결과는 각각 2/3과 1이다.
- **SLOPE**, **INTERCEPT**, **STEYX**는 y 범위를 먼저, x 범위를 두 번째로 받는다. **FORECAST.LINEAR**는 두 범위 앞에 예측할 새 x값을 받는다. x값이 모두 같으면 회귀 직선을 구할 수 없다. **STEYX**에는 숫자 쌍이 세 개 이상 필요하다.

두 범위의 셀 개수가 다르면 `#N/A`가 표시된다. 각 위치에서 두 셀이 모두 숫자일 때만 계산에 사용한다. 예를 들어 한쪽 범위의 가운데 셀이 비어 있으면 반대쪽 가운데 값도 그 쌍에서 제외된다. 셀의 숫자 0은 계산에 포함된다. 함수 모음에서는 각 관측 범위에 최대 4,096셀까지 입력할 수 있다.

## 검증

[합성 수식 1,388건](../verification/office-oracle/xlsx-regression-baseline.json)의 원식과 함수 모음 수식을 한국어 Excel 16.0.20729에서 재계산하고 Rust·WASM의 저장 전후 결과와 비교했다. 숫자는 상대 오차 10⁻¹² 이내인지 확인하고 0과 오류는 정확히 비교했다. 표본 크기, 문자와 빈 셀, 분산이 0인 표본, 음의 상관관계 및 셀 오류를 포함한다. 회귀 함수는 원식을 그대로 저장하며 관측값과 새 x값을 바꾸면 다시 계산한다.

```powershell
node --test --test-concurrency=1 tests/xlsx/regression-functions.test.mjs
powershell.exe -NoProfile -File verification/office-oracle/capture-xlsx-gallery.ps1 -Group regression
```

두 번째 검증에는 Windows용 Excel이 필요하다. 다른 버전의 Excel 및 매우 큰 수나 차이가 극히 작은 값의 정밀도는 별도 검증이 필요하다.
