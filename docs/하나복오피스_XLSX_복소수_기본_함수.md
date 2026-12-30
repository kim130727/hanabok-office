# XLSX-681~690 복소수 기본 함수

**수식 → 함수 모음 → 복소수**에서 함수를 선택한다. 복소수를 직접 입력할 때는 `"3+4i"`처럼 큰따옴표로 묶고, 셀을 참조할 때는 `A2`처럼 주소만 입력한다. 아래 표의 링크에서 Microsoft의 함수 설명을 볼 수 있다.

| 기능 | 함수 | 인수 | 결과 |
| --- | --- | --- | --- |
| XLSX-681 | [COMPLEX](https://support.microsoft.com/en-us/excel/functions/complex-function) | 실수부, 허수부, [허수 단위] | 실수부와 허수부로 복소수 문자열을 만듭니다. |
| XLSX-682 | [IMABS](https://support.microsoft.com/en-us/excel/functions/imabs-function) | 복소수 | 복소수의 절댓값을 구합니다. |
| XLSX-683 | [IMAGINARY](https://support.microsoft.com/en-us/excel/functions/imaginary-function) | 복소수 | 복소수의 허수부 계수를 구합니다. |
| XLSX-684 | [IMREAL](https://support.microsoft.com/en-us/excel/functions/imreal-function) | 복소수 | 복소수의 실수부를 구합니다. |
| XLSX-685 | [IMARGUMENT](https://support.microsoft.com/en-us/excel/functions/imargument-function) | 복소수 | 복소수의 편각을 라디안으로 구합니다. |
| XLSX-686 | [IMCONJUGATE](https://support.microsoft.com/en-us/excel/functions/imconjugate-function) | 복소수 | 허수부의 부호를 바꾼 켤레복소수를 구합니다. |
| XLSX-687 | [IMSUM](https://support.microsoft.com/en-us/excel/functions/imsum-function) | 복소수 또는 범위, … | 복소수의 합을 구합니다. |
| XLSX-688 | [IMSUB](https://support.microsoft.com/en-us/excel/functions/imsub-function) | 첫 번째 복소수, 두 번째 복소수 | 첫 번째 복소수에서 두 번째 복소수를 뺍니다. |
| XLSX-689 | [IMPRODUCT](https://support.microsoft.com/en-us/excel/functions/improduct-function) | 복소수 또는 범위, … | 복소수의 곱을 구합니다. |
| XLSX-690 | [IMDIV](https://support.microsoft.com/en-us/excel/functions/imdiv-function) | 분자, 분모 | 첫 번째 복소수를 두 번째 복소수로 나눕니다. |

## 입력과 결과

- `COMPLEX(3,4)`는 `3+4i`, `COMPLEX(3,-1,"j")`는 `3-j`를 반환한다. 허수 단위는 소문자 i 또는 j다. 대문자를 세 번째 인수에 넣으면 `#VALUE!`가 나온다.
- A2에 `3+4i`, B2에 `1-2i`를 넣고 아래 수식을 각각 다른 셀에 입력한다. 참조 셀을 바꾸면 결과도 바뀐다.

| 수식 | 결과 | 반환형 |
| --- | --- | --- |
| `IMABS(A2)` | 5 | 숫자 |
| `IMAGINARY(A2)` | 4 | 숫자 |
| `IMREAL(A2)` | 3 | 숫자 |
| `IMARGUMENT(A2)` | 약 0.927295218 | 숫자, 라디안 |
| `IMCONJUGATE(A2)` | 3-4i | 문자열 |
| `IMSUM(A2:B2)` | 4+2i | 문자열 |
| `IMSUB(A2,B2)` | 2+6i | 문자열 |
| `IMPRODUCT(A2:B2)` | 11-2i | 문자열 |
| `IMDIV(A2,B2)` | -1+2i | 문자열 |

## 범위와 예외

- IMSUM과 IMPRODUCT에서는 1~255개의 인수를 지정할 수 있다. 현재 시트의 단일 셀과 직사각형 범위를 합계 4,096셀까지 참조한다. 저장할 수식이 8,191자를 넘거나 결과 셀을 직접 참조하면 입력을 차단한다.
- IMPRODUCT에서 빈 셀은 0으로 계산한다. 수식으로 만든 빈 문자열은 `#NUM!`이다. `"1 + 2i"`에는 공백이 허용되지만 `"1 2"`와 `"1 - i"`는 숫자로 해석할 수 없다.
- i와 j를 혼용하면 한국어 Excel 16.0.20729 기준으로 IMSUM과 IMPRODUCT는 `#VALUE!`, IMSUB와 IMDIV는 `#NUM!`을 반환한다. IMDIV의 분모가 0이면 `#NUM!`, IMARGUMENT에 0을 넣으면 `#DIV/0!`이다.

## 저장 및 검증

셀과 범위의 공백, 빈 문자열, 허수 단위를 처리하는 수식에는 LET과 MAP을 쓴다. MAP을 지원하지 않는 기준 Excel에서는 원래 복소수 함수에 참조를 그대로 전달한다. 갤러리 미리보기에서 실제 저장할 수식을 확인할 수 있다.

한국어 Excel 16.0.20729에서 [2,827건의 원식](../verification/office-oracle/xlsx-complex-baseline.json)과 갤러리 수식을 재계산했다. [단위 테스트](../tests/xlsx/complex-functions.test.mjs)에서 WASM 저장 전과 재열기 후 수식 및 결과를 대조한다. 숫자는 상대 오차 1e-12 이내로 비교하고 문자열과 오류 코드는 정확히 일치해야 한다. 다른 Excel 빌드에서의 재계산은 미확인이다.
