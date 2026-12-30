# XLSX-551~560 연속 확률분포

수식 탭에서 **함수 모음 → 연속 분포**를 열고 계산할 함수를 선택한다. 예를 들어 평균 10, 표준편차 2인 정규분포의 중앙값을 구하려면 **NORM.INV**에 `50%, 10, 2`를 입력한다. 결과 셀에 10이 표시된다.

## 함수와 입력 예시

함수 이름의 링크는 Microsoft Excel 도움말로 연결된다. 인수는 쉼표로 구분한다.

| 기능 | 함수 | 인수 순서 | 입력 예시 |
| --- | --- | --- | --- |
| XLSX-551 | [NORM.DIST](https://support.microsoft.com/en-us/excel/functions/norm-dist-function) | 값, 평균, 표준편차, 누적 | `0, 0, 1, TRUE` |
| XLSX-552 | [NORM.INV](https://support.microsoft.com/en-us/excel/functions/norm-inv-function) | 확률, 평균, 표준편차 | `50%, 10, 2` |
| XLSX-553 | [NORM.S.DIST](https://support.microsoft.com/en-us/excel/functions/norm-s-dist-function) | 표준화 값, 누적 | `0, TRUE` |
| XLSX-554 | [NORM.S.INV](https://support.microsoft.com/en-us/excel/functions/norm-s-inv-function) | 확률 | `97.5%` |
| XLSX-555 | [LOGNORM.DIST](https://support.microsoft.com/en-us/excel/functions/lognorm-dist-function) | 값, 로그 평균, 로그 표준편차, 누적 | `1, 0, 1, TRUE` |
| XLSX-556 | [LOGNORM.INV](https://support.microsoft.com/en-us/excel/functions/lognorm-inv-function) | 확률, 로그 평균, 로그 표준편차 | `50%, 0, 1` |
| XLSX-557 | [EXPON.DIST](https://support.microsoft.com/en-us/excel/functions/expon-dist-function) | 값, 발생률 λ, 누적 | `1, 2, FALSE` |
| XLSX-558 | [WEIBULL.DIST](https://support.microsoft.com/en-us/excel/functions/weibull-dist-function) | 값, 형상 α, 척도 β, 누적 | `1, 2, 3, TRUE` |
| XLSX-559 | [BETA.DIST](https://support.microsoft.com/en-us/excel/functions/beta-dist-function) | 값, α, β, 누적, 하한(선택), 상한(선택) | `2, 2, 3, TRUE, 0, 4` |
| XLSX-560 | [BETA.INV](https://support.microsoft.com/en-us/excel/functions/beta-inv-function) | 확률, α, β, 하한(선택), 상한(선택) | `50%, 2, 3` |

- **누적**에 `TRUE`를 넣으면 해당 값 이하일 확률을, `FALSE`를 넣으면 해당 위치의 확률밀도를 구한다. 예를 들어 표준정규분포에서 0의 누적확률은 0.5, 확률밀도는 약 0.398942다.
- **역함수**의 확률에는 0과 1 사이의 소수, 백분율 또는 셀 주소를 넣는다. 양 끝값은 기준 Excel에서 `#NUM!`이다.
- **베타분포**의 기본 구간은 0~1이다. 하한을 생략하고 상한만 지정할 때는 `BETA.DIST(2,2,3,TRUE,,4)`처럼 하한 자리를 비운다.
- 같은 시트의 단일 셀을 참조할 수 있다. 여러 셀 범위, 외부 참조, 직접 순환 참조는 함수 모음에서 입력할 수 없다. 기존 내용이 있는 셀은 교체 여부를 확인한다.

## Excel 경계값과 저장

한국어 Excel 16.0.20729에서 확인한 다음 규칙은 함수 모음의 수식 미리보기에 반영된다. 조건을 수식에 남겨 참조 셀이 바뀌면 다시 계산한다.

- 유효한 모수에서 `WEIBULL.DIST(0,1,2,FALSE)`의 결과는 0이다.
- 베타분포의 밀도는 구간 변환 전 값이 0이고 α가 1 이하이거나, 값이 1이고 β가 1 이하이면 `#NUM!`이다. 나머지 경우 유효한 구간의 양 끝에서는 0이다. 예를 들어 `BETA.DIST(0,1,2,FALSE,-1,2)`는 구간 안에서도 `#NUM!`이고 `BETA.DIST(2,1,2,FALSE,2,6)`은 0이다.
- `BETA.INV`는 하한과 상한을 지정해도 확률 0과 1에서 `#NUM!`이다. 참조한 셀의 오류가 있으면 원래 함수로 계산한다.

## 검증 범위

[합성 통합 문서의 원식 730건](../verification/office-oracle/xlsx-distribution-baseline.json)에 대해 Excel 원식 및 함수 모음 수식의 결과와 Rust·WASM 저장 전후 값을 비교한다. 숫자의 상대 오차는 10⁻¹²까지 허용하고 0과 오류는 정확히 비교한다. 모든 Excel 버전이나 극단적인 꼬리 확률의 수치 정밀도까지 보증하지 않는다.

```powershell
node --test --test-concurrency=1 tests/xlsx/distribution-functions.test.mjs
powershell.exe -NoProfile -File verification/office-oracle/capture-xlsx-gallery.ps1 -Group distribution
```

두 번째 명령은 Windows용 Excel이 필요하다. [화면 검사](../verification/xlsx/integer-functions.spec.mjs)에서는 선택 상태, 키보드 이동, 360px 폭, 표시 형식과 저장 후 재열기를 확인한다.
