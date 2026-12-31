# XLSX-701~710 복소수 특수 함수와 베셀 함수

**수식 → 함수 모음 → 복소수·베셀**에서 함수를 선택한다. 복소수는 `"3+4i"`처럼 큰따옴표로 묶거나 현재 시트의 셀 주소로 지정한다. 베셀 함수는 실수와 차수를 쉼표로 구분해 입력한다. 표에서 함수 이름을 누르면 Microsoft의 설명을 볼 수 있다.

| 기능 | 함수 | 인수 | 동작 |
| --- | --- | --- | --- |
| XLSX-701 | [IMCOSH](https://support.microsoft.com/en-us/excel/functions/imcosh-function) | 복소수 | 복소수의 쌍곡코사인을 구합니다. |
| XLSX-702 | [IMCOT](https://support.microsoft.com/en-us/excel/functions/imcot-function) | 복소수 | 복소수의 코탄젠트를 구합니다. |
| XLSX-703 | [IMSEC](https://support.microsoft.com/en-us/excel/functions/imsec-function) | 복소수 | 복소수의 시컨트를 구합니다. |
| XLSX-704 | [IMCSC](https://support.microsoft.com/en-us/excel/functions/imcsc-function) | 복소수 | 복소수의 코시컨트를 구합니다. |
| XLSX-705 | [IMSECH](https://support.microsoft.com/en-us/excel/functions/imsech-function) | 복소수 | 복소수의 쌍곡시컨트를 구합니다. |
| XLSX-706 | [IMCSCH](https://support.microsoft.com/en-us/excel/functions/imcsch-function) | 복소수 | 복소수의 쌍곡코시컨트를 구합니다. |
| XLSX-707 | [BESSELI](https://support.microsoft.com/en-us/excel/functions/besseli-function) | 실수 x, 차수 n | 지정한 차수의 제1종 변형 베셀 함수 값을 구합니다. |
| XLSX-708 | [BESSELJ](https://support.microsoft.com/en-us/excel/functions/besselj-function) | 실수 x, 차수 n | 지정한 차수의 제1종 베셀 함수 값을 구합니다. |
| XLSX-709 | [BESSELK](https://support.microsoft.com/en-us/excel/functions/besselk-function) | 실수 x, 차수 n | 지정한 차수의 제2종 변형 베셀 함수 값을 구합니다. |
| XLSX-710 | [BESSELY](https://support.microsoft.com/en-us/excel/functions/bessely-function) | 실수 x, 차수 n | 지정한 차수의 제2종 베셀 함수 값을 구합니다. |

## 복소수의 허수 단위와 원점

결과는 문자열이다. i와 j는 소문자로 입력한다. 허수부가 있으면 입력한 허수 단위를 유지한다. 아래 표는 한국어 Excel 16.0.20729와 WASM에서 같은 결과가 나온 예다.

| 함수 | 입력 `"j"` | 입력 `0` |
| --- | --- | --- |
| IMCOSH | `0.54030230586814` | `1` |
| IMCOT | `-1.31303528549933j` | `#NUM!` |
| IMSEC | `0.648054273663885` | `1` |
| IMCSC | `-0.850918128239322j` | `#NUM!` |
| IMSECH | `1.85081571768093` | `1` |
| IMCSCH | `-1.18839510577812j` | `#NUM!` |

0에 가까운 순허수는 분모의 반올림에 민감하다. 기준 Excel의 `IMCOT("0.00000001i")`는 `#NUM!`이고 `IMCSC("0.00000001i")`는 `-90071992.5474099i`이다. 셀 참조의 빈 문자열, 공백과 매우 큰 입력을 처리하는 수식에는 LET과 MAP이 표시될 수 있다. MAP이 없는 기준 Excel에서는 원래 복소수 함수로 계산한다.

## 베셀 함수의 차수와 계산 범위

- A2에 2, B2에 1.9를 입력한 뒤 BESSELJ의 인수로 `A2, B2`를 지정하면 차수 1로 계산한 약 0.576725가 나온다. 소수 부분을 버리기 전에 음수 여부를 확인하므로 B2가 -0.5이면 `#NUM!`이 나온다.
- BESSELK와 BESSELY는 x가 0 이하일 때 `#NUM!`을 반환한다. 베셀 함수 네 종류의 정상 결과는 숫자다.
- BESSELI에서 |x|가 20 이상이고 차수가 2~12이면 기준 Excel의 근사 방식을 따르기 위해 높은 차수부터 인접 차수의 비율을 계산한다. 각 단계에서 `r(k) = x / (2k + x × r(k+1))`을 쓰고 0차 값에 1차부터 목표 차수까지의 비율을 곱한다. 시작 깊이는 `2 × (n + floor(√(40n)))`이다. 범위 밖에서는 엔진의 기본 계산을 사용한다. 셀로 차수를 지정한 경우 값이 바뀌어도 다시 계산한다.

## 실측 비교와 한계

한국어 Excel 16.0.20729에서 [합성 사례 3,880건](../verification/office-oracle/xlsx-special-baseline.json)의 원식과 갤러리 수식을 재계산했다. 오류 코드는 모두 일치했다. [저장·재열기 검사](../tests/xlsx/special-functions.test.mjs)에서 기준을 적용한 방법은 다음과 같다.

- 복소수 결과 105건은 표기나 끝자리가 달라 Excel과 WASM 문자열을 각각 고정했다. 허수 단위를 확인하고 실수부와 허수부의 오차를 각 성분 중 큰 절댓값의 1e-12 또는 절대 오차 1e-15 중 큰 값 이내로 검사한다. IMCOT·IMCSC의 허수부 절댓값이 100을 넘는 경우 상대 기준은 6e-11이다.
- 베셀 함수 1,201건은 Excel과의 상대 차이가 1e-12를 넘어 WASM 기준값을 별도로 기록했다. WASM 결과는 기록값 대비 상대 오차 1e-12 이내여야 한다. Excel과의 비교 한도는 아래와 같다.

| 함수 | 실측 최대 상대 차이 | 회귀 검사 한도 |
| --- | ---: | ---: |
| BESSELI | 5.48e-7 미만 | 1e-6 |
| BESSELJ | 7.04e-5 미만 | 8e-5 |
| BESSELK | 1.66e-7 미만 | 1e-6 |
| BESSELY | 5.47e-7 미만 | 1e-6 |

가장 큰 상대 차이는 `BESSELJ(8.5,2)`에서 나타났다. 기준 Excel은 약 0.02232316948, WASM은 약 0.02232473961이다. 이 수치는 기록된 사례에 한정된다. 다른 Excel 빌드나 모든 입력의 오차를 보장하지 않는다.
