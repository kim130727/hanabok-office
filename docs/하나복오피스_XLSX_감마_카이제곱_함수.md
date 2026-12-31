# XLSX-561~570 감마·카이제곱 함수

**수식 → 함수 모음 → 감마·카이제곱**에서 함수를 선택한다. 자유도가 2인 카이제곱분포에서 오른쪽 꼬리 확률 5%에 해당하는 값을 찾으려면 **CHISQ.INV.RT**에 `5%, 2`를 입력한다. 왼쪽부터 누적한 확률 95%를 쓰는 `CHISQ.INV(95%,2)`와 같은 약 5.991465가 나온다.

## 함수와 인수

함수 이름을 선택하면 Microsoft Excel 도움말이 열린다.

| 기능 | 함수 | 인수 순서 | 입력 예시 |
| --- | --- | --- | --- |
| XLSX-561 | [GAMMA](https://support.microsoft.com/en-us/excel/functions/gamma-function) | 값 | `5` |
| XLSX-562 | [GAMMA.DIST](https://support.microsoft.com/en-us/excel/functions/gamma-dist-function) | 값, 형상 α, 척도 β, 누적 | `2, 3, 1, TRUE` |
| XLSX-563 | [GAMMA.INV](https://support.microsoft.com/en-us/excel/functions/gamma-inv-function) | 확률, 형상 α, 척도 β | `50%, 3, 1` |
| XLSX-564 | [GAMMALN](https://support.microsoft.com/en-us/excel/functions/gammaln-function) | 양수 | `5` |
| XLSX-565 | [GAMMALN.PRECISE](https://support.microsoft.com/en-us/excel/functions/gammaln-precise-function) | 양수 | `5` |
| XLSX-566 | [CHISQ.DIST](https://support.microsoft.com/en-us/excel/functions/chisq-dist-function) | 값, 자유도, 누적 | `2, 2, TRUE` |
| XLSX-567 | [CHISQ.DIST.RT](https://support.microsoft.com/en-us/excel/functions/chisq-dist-rt-function) | 값, 자유도 | `2, 2` |
| XLSX-568 | [CHISQ.INV](https://support.microsoft.com/en-us/excel/functions/chisq-inv-function) | 누적확률, 자유도 | `95%, 2` |
| XLSX-569 | [CHISQ.INV.RT](https://support.microsoft.com/en-us/excel/functions/chisq-inv-rt-function) | 오른쪽 꼬리 확률, 자유도 | `5%, 2` |
| XLSX-570 | [CHISQ.TEST](https://support.microsoft.com/en-us/excel/functions/chisq-test-function) | 관측도수 범위, 기대도수 범위 | `A2:A4, B2:B4` |

- **GAMMA**는 0과 음의 정수에서 `#NUM!`을 반환한다. **GAMMALN**과 **GAMMALN.PRECISE**에는 양수를 입력한다.
- **누적**에 `TRUE`를 입력하면 해당 값 이하일 확률을, `FALSE`를 입력하면 해당 위치의 확률밀도를 구한다. 기준 Excel에서 `GAMMA.DIST(0,1,2,FALSE)`는 `#NUM!`이다.
- **확률**은 소수, 백분율 또는 같은 시트의 단일 셀로 입력한다. **GAMMA.INV**와 **CHISQ.INV**는 확률 0에서 0, 확률 1에서 `#NUM!`을 반환한다. **CHISQ.INV.RT**는 확률 0에서 `#NUM!`, 확률 1에서 0을 반환한다.
- **자유도**는 소수 부분을 버린다. 1보다 작은 자유도는 `#NUM!`이다.

## 카이제곱 검정

예를 들어 A2:A4에 3, 4, 5를, B2:B4에 1, 2, 3을 입력하면 `CHISQ.TEST(A2:A4,B2:B4)`의 p값은 약 0.025562다. 기대도수에는 양수를 권장한다. 검정에 필요한 표본 조건은 사용자가 별도로 확인해야 한다.

함수 모음은 같은 시트에서 관측 범위와 기대 범위를 각각 4,096셀까지 받는다. 두 범위의 셀 개수가 다르면 일반적으로 `#N/A`가 표시된다. 셀 개수가 같고 모양만 다르면 행을 따라 왼쪽부터 대응시킨다. 관측 범위가 한 행이나 한 열이면 셀 개수에서 1을 빼고, 표라면 행과 열 개수에서 각각 1을 뺀 뒤 곱해 자유도를 구한다.

보정이 필요한 경우 미리보기에 조건식이 표시된다. 원래 함수의 결과를 우선 사용하고, 계산 엔진에서 도수 쌍을 처리하지 못하는 경우에만 참조 셀로 검정 통계량을 계산한다. 숫자 쌍이 없는 범위, 기대도수 0과 입력 오류를 구별한다. 보정식에는 LET과 TOCOL이 쓰일 수 있다.

## 검증

[한국어 Excel 16.0.20729 원식 1,179건](../verification/office-oracle/xlsx-gamma-baseline.json)을 기준으로 함수 모음 수식과 Rust·WASM 저장 전후 결과를 비교한다. 숫자의 상대 오차는 10⁻¹²까지 허용하며 0과 오류는 정확히 비교한다. 참조 셀 수정, 순환 참조 차단과 기존 내용 보호도 검사한다.

```powershell
node --test --test-concurrency=1 tests/xlsx/gamma-functions.test.mjs
powershell.exe -NoProfile -File verification/office-oracle/capture-xlsx-gallery.ps1 -Group gamma
```

두 번째 명령에는 Windows용 Excel이 필요하다. 다른 버전의 Excel 및 극단적인 꼬리 확률에서의 수치 정밀도는 별도 검증이 필요하다.
