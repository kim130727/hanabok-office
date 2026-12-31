# XLSX-581~590 검정 및 t분포

**수식 → 함수 모음 → 검정·t분포**에서 함수를 고른다. 두 표본의 평균을 양측 등분산 t검정으로 비교하려면 **T.TEST**에 `A2:A4, B2:B4, 2, 2`를 입력한다. 예를 들어 A열 표본이 3, 4, 5이고 B열 표본이 1, 2, 3이면 p값은 약 0.070484다.

## 함수와 인수

함수 이름의 링크는 Microsoft Excel 도움말로 연결된다.

| 기능 | 함수 | 인수 순서 | 입력 예시 |
| --- | --- | --- | --- |
| XLSX-581 | [F.INV.RT](https://support.microsoft.com/en-us/excel/functions/f-inv-rt-function) | 오른쪽 꼬리 확률, 분자 자유도, 분모 자유도 | `5%, 5, 10` |
| XLSX-582 | [F.TEST](https://support.microsoft.com/en-us/excel/functions/f-test-function) | 첫째 표본 범위, 둘째 표본 범위 | `A2:A4, B2:B4` |
| XLSX-583 | [T.DIST](https://support.microsoft.com/en-us/excel/functions/t-dist-function) | 값, 자유도, 누적 | `1, 10, TRUE` |
| XLSX-584 | [T.DIST.2T](https://support.microsoft.com/en-us/excel/functions/t-dist-2t-function) | 값의 절댓값, 자유도 | `2, 10` |
| XLSX-585 | [T.DIST.RT](https://support.microsoft.com/en-us/excel/functions/t-dist-rt-function) | 값, 자유도 | `2, 10` |
| XLSX-586 | [T.INV](https://support.microsoft.com/en-us/excel/functions/t-inv-function) | 누적확률, 자유도 | `95%, 10` |
| XLSX-587 | [T.INV.2T](https://support.microsoft.com/en-us/excel/functions/t-inv-2t-function) | 양측 확률, 자유도 | `5%, 10` |
| XLSX-588 | [T.TEST](https://support.microsoft.com/en-us/excel/functions/t-test-function) | 첫째 표본 범위, 둘째 표본 범위, 꼬리 수, 검정 유형 | `A2:A4, B2:B4, 2, 2` |
| XLSX-589 | [Z.TEST](https://support.microsoft.com/en-us/excel/functions/z-test-function) | 표본 범위, 가설 평균, 모집단 표준편차(선택) | `A2:A4, 4` |
| XLSX-590 | [CONFIDENCE.NORM](https://support.microsoft.com/en-us/excel/functions/confidence-norm-function) | 유의수준, 모집단 표준편차, 표본 크기 | `5%, 2, 100` |

## 검정과 꼬리 방향 선택

- **F.TEST**는 두 표본의 분산을 비교한다. 각 표본에 숫자가 두 개 이상 있어야 하며 분산이 0이면 `#DIV/0!`이 표시된다.
- **T.TEST**의 세 번째 인수는 단측 1, 양측 2다. 네 번째 인수는 대응표본 1, 독립표본 등분산 2, 독립표본 이분산 3이다. 대응표본의 셀 수가 다르면 `#N/A`가 표시된다.
- **Z.TEST**는 모집단 표준편차를 생략하면 표본 표준편차를 사용한다. 기준 Excel은 빈 표본에서 `#N/A`, 숫자가 한 개뿐인 표본에서 `#DIV/0!`을 반환한다.
- **T.DIST**에서 `TRUE`는 왼쪽 누적확률, `FALSE`는 확률밀도다. 오른쪽 꼬리 확률은 **T.DIST.RT**, 양쪽 꼬리 확률의 합은 **T.DIST.2T**로 구한다. 후자에는 t값의 절댓값을 넣는다.
- **T.INV**는 왼쪽 누적확률을 받는다. **T.INV.2T**는 양쪽 꼬리 확률의 합을 받으므로 95% 양측 신뢰구간의 임계값을 구할 때는 5%를 입력한다.
- **CONFIDENCE.NORM**은 평균의 신뢰구간 반폭을 반환한다. 예를 들어 유의수준 5%, 모집단 표준편차 2, 표본 크기 100이면 결과는 약 0.391993이다. 표본평균에서 반폭을 빼고 더하면 각각 하한과 상한이 된다.

표본은 같은 시트의 범위를 각각 4,096셀까지 입력할 수 있다. 확률과 유의수준은 소수 또는 백분율로 입력한다. 참조 셀을 수정하면 수식이 다시 계산된다.

## 기준 Excel과의 비교

한국어 Excel 16.0.20729에서 [합성 원식 1,622건](../verification/office-oracle/xlsx-inference-baseline.json)과 함수 모음 수식을 재계산하고 Rust·WASM으로 저장 전후 결과를 대조했다. 숫자는 상대 오차 10⁻¹² 이내인지 확인하고 0과 오류는 정확히 비교했다.

기준 Excel에서 `T.INV.2T`에 1 초과 2 미만을 입력하면 왼쪽 누적확률 1−p/2에 해당하는 음수가 관찰됐다. 파일 호환을 위해 이 동작을 반영했다. 실제 검정에서는 0보다 크고 1 이하인 확률을 사용한다. 다른 Excel 버전과 극단적인 꼬리 확률의 정밀도는 별도 검증이 필요하다.

```powershell
node --test --test-concurrency=1 tests/xlsx/inference-functions.test.mjs
powershell.exe -NoProfile -File verification/office-oracle/capture-xlsx-gallery.ps1 -Group inference
```

두 번째 검증에는 Windows용 Excel이 필요하다.
