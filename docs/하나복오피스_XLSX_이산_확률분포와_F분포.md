# XLSX-571~580 이산 확률분포와 F분포

**수식 → 함수 모음 → 이산·F분포**에서 함수를 선택한다. 성공 확률이 50%인 시행을 다섯 번 반복할 때 한 번 이상 세 번 이하로 성공할 확률은 **BINOM.DIST.RANGE**에 `5, 50%, 1, 3`을 입력해 구한다. 결과는 25/32, 즉 78.125%다.

## 함수와 인수

함수 이름의 링크는 Microsoft Excel 도움말로 연결된다. 동일한 시트의 셀 주소를 인수로 쓸 수 있다.

| 기능 | 함수 | 인수 순서 | 입력 예시 |
| --- | --- | --- | --- |
| XLSX-571 | [BINOM.DIST](https://support.microsoft.com/en-us/excel/functions/binom-dist-function) | 성공 횟수, 시행 횟수, 성공 확률, 누적 | `2, 5, 50%, FALSE` |
| XLSX-572 | [BINOM.DIST.RANGE](https://support.microsoft.com/en-us/excel/functions/binom-dist-range-function) | 시행 횟수, 성공 확률, 최소 횟수, 최대 횟수(선택) | `5, 50%, 1, 3` |
| XLSX-573 | [BINOM.INV](https://support.microsoft.com/en-us/excel/functions/binom-inv-function) | 시행 횟수, 성공 확률, 기준 확률 | `10, 25%, 95%` |
| XLSX-574 | [NEGBINOM.DIST](https://support.microsoft.com/en-us/excel/functions/negbinom-dist-function) | 실패 횟수, 목표 성공 횟수, 성공 확률, 누적 | `2, 3, 50%, TRUE` |
| XLSX-575 | [HYPGEOM.DIST](https://support.microsoft.com/en-us/excel/functions/hypgeom-dist-function) | 표본 성공 수, 표본 크기, 모집단 성공 수, 모집단 크기, 누적 | `1, 5, 6, 20, FALSE` |
| XLSX-576 | [POISSON.DIST](https://support.microsoft.com/en-us/excel/functions/poisson-dist-function) | 발생 횟수, 평균, 누적 | `2, 3, TRUE` |
| XLSX-577 | [PROB](https://support.microsoft.com/en-us/excel/functions/prob-function) | 값 범위, 확률 범위, 하한, 상한(선택) | `A2:A4, B2:B4, 1, 2` |
| XLSX-578 | [F.DIST](https://support.microsoft.com/en-us/excel/functions/f-dist-function) | 값, 분자 자유도, 분모 자유도, 누적 | `1, 5, 5, TRUE` |
| XLSX-579 | [F.DIST.RT](https://support.microsoft.com/en-us/excel/functions/f-dist-rt-function) | 값, 분자 자유도, 분모 자유도 | `1, 5, 5` |
| XLSX-580 | [F.INV](https://support.microsoft.com/en-us/excel/functions/f-inv-function) | 누적확률, 분자 자유도, 분모 자유도 | `95%, 5, 10` |

## 원하는 확률 선택하기

- **BINOM.DIST**, **NEGBINOM.DIST**, **HYPGEOM.DIST**, **POISSON.DIST**에서 누적 인수가 `TRUE`이면 지정한 횟수 이하일 확률, `FALSE`이면 해당 횟수가 나올 확률을 구한다. 음이항분포에서 세는 횟수는 목표 성공 횟수를 달성하기 전까지의 실패 횟수다.
- **BINOM.DIST.RANGE**는 양 끝을 포함한다. 최대 횟수를 생략하면 최소 횟수에 해당하는 확률만 구한다. **BINOM.INV**는 성공 확률과 기준 확률을 각각 소수나 백분율로 받는다.
- **PROB**에는 셀 개수가 같은 값 범위와 확률 범위를 지정한다. 예를 들어 A2:A4에 1, 2, 3을, B2:B4에 0.25, 0, 0.75를 입력하면 `PROB(A2:A4,B2:B4,1,2)`는 0.25다. 상한을 생략하면 하한과 같은 값의 확률만 합한다. 각 범위는 최대 4,096셀이다.
- **F분포**는 연속분포다. **F.DIST**에서 `FALSE`는 확률밀도, `TRUE`는 왼쪽 누적확률이다. **F.DIST.RT**는 오른쪽 꼬리 확률을 구한다. **F.INV**는 왼쪽 누적확률이 0 이상 1 미만일 때 쓴다.

## Excel과 계산 결과 비교

한국어 Excel 16.0.20729에서 [합성 수식 1,517건](../verification/office-oracle/xlsx-discrete-baseline.json)의 원식과 함수 모음에서 저장한 수식의 재계산 결과가 일치했다. Rust·WASM 저장 전후에는 1,501건이 Excel과 일치했다. 숫자는 상대 오차 10⁻¹² 이내인지 확인하고 0과 오류는 정확히 비교했다.

**BINOM.INV 경계값**은 기준 확률과 누적확률이 같은 경우 16건에서 WASM 결과가 Excel보다 1 작았다. 예를 들어 `BINOM.INV(5,50%,50%)`는 WASM에서 2, Excel에서 재계산하면 3이다. `BINOM.INV(3,50%,50%)`는 두 환경 모두 1이다. 이 차이는 시행 횟수에 따라 달라 원래 함수를 유지했다. 해당 사례는 기준 파일에 두 값을 기록해 각각 검증한다.

기준 Excel에서 관찰한 확률 경계와 복원하지 않는 추출의 가능한 성공 횟수, PROB의 확률 합계와 셀 개수 검사를 수식으로 반영했다. 입력 전 **저장할 수식 보기**에서 긴 수식을 확인할 수 있다. 다른 버전의 Excel 및 극단적인 꼬리 확률의 정밀도는 별도 검증이 필요하다.

```powershell
node --test --test-concurrency=1 tests/xlsx/discrete-functions.test.mjs
powershell.exe -NoProfile -File verification/office-oracle/capture-xlsx-gallery.ps1 -Group discrete
```

두 번째 검증에는 Windows용 Excel이 필요하다.
