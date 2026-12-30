# XLSX-691~700 복소수 변환 함수

**수식 → 함수 모음 → 복소수 변환**에서 함수를 고른다. 복소수는 `"3+4i"`처럼 큰따옴표로 묶거나 현재 시트의 셀 주소로 지정한다. 실수는 숫자로 직접 넣을 수 있다. 아래 함수 이름을 누르면 Microsoft의 설명으로 이동한다.

| 기능 | 함수 | 인수 | 동작 |
| --- | --- | --- | --- |
| XLSX-691 | [IMEXP](https://support.microsoft.com/en-us/excel/functions/imexp-function) | 복소수 | 복소수를 지수로 하는 자연상수 e의 거듭제곱을 구합니다. |
| XLSX-692 | [IMLN](https://support.microsoft.com/en-us/excel/functions/imln-function) | 복소수 | 복소수의 자연로그를 구합니다. |
| XLSX-693 | [IMLOG10](https://support.microsoft.com/en-us/excel/functions/imlog10-function) | 복소수 | 복소수의 상용로그를 구합니다. |
| XLSX-694 | [IMLOG2](https://support.microsoft.com/en-us/excel/functions/imlog2-function) | 복소수 | 밑이 2인 복소수의 로그를 구합니다. |
| XLSX-695 | [IMPOWER](https://support.microsoft.com/en-us/excel/functions/impower-function) | 복소수, 실수 지수 | 복소수를 실수 지수로 거듭제곱합니다. |
| XLSX-696 | [IMSQRT](https://support.microsoft.com/en-us/excel/functions/imsqrt-function) | 복소수 | 복소수의 제곱근 중 주값을 구합니다. |
| XLSX-697 | [IMSIN](https://support.microsoft.com/en-us/excel/functions/imsin-function) | 복소수 | 복소수의 사인을 구합니다. |
| XLSX-698 | [IMCOS](https://support.microsoft.com/en-us/excel/functions/imcos-function) | 복소수 | 복소수의 코사인을 구합니다. |
| XLSX-699 | [IMTAN](https://support.microsoft.com/en-us/excel/functions/imtan-function) | 복소수 | 복소수의 탄젠트를 구합니다. |
| XLSX-700 | [IMSINH](https://support.microsoft.com/en-us/excel/functions/imsinh-function) | 복소수 | 복소수의 쌍곡사인을 구합니다. |

## 예제

A2에 `3+4j`, B2에 숫자 2를 넣고 결과 셀을 선택한다. IMPOWER에서 `A2, B2`를 입력하면 `-7+24j`가 나온다. B2를 0.5로 바꾸면 `2+j`로 다시 계산한다. 아래 표의 결과는 모두 문자열이다.

| 수식 | 결과 |
| --- | --- |
| `IMEXP(0)` | `1` |
| `IMLN("i")` | `1.5707963267949i` |
| `IMLOG10(100)` | `2` |
| `IMLOG2(8)` | `3` |
| `IMPOWER("3+4j",2)` | `-7+24j` |
| `IMSQRT("3+4i")` | `2+i` |
| `IMSIN("i")` | `1.1752011936438i` |
| `IMCOS("i")` | `1.54308063481524` |
| `IMTAN("i")` | `0.761594155955765i` |
| `IMSINH("i")` | `0.841470984807897i` |

## 정의역과 계산 범위

- IMPOWER의 두 번째 인수는 실수 지수다. 숫자로 변환할 수 없는 지수는 `#VALUE!`가 된다. 0의 0승, 0의 음수 거듭제곱과 0의 로그는 `#NUM!`이다.
- 허수 단위는 소문자 i 또는 j다. `"1 + 2i"`처럼 부호 주위의 공백은 허용한다. 잘못된 표기나 빈 문자열은 `#NUM!`이다.
- 한국어 Excel 16.0.20729에서 `IMEXP(709.7)`은 유한한 값을 반환하고 `IMEXP(709.700001)`은 `#NUM!`이다. `IMEXP(-710)`은 `0`이다. 실수부가 매우 크고 허수부도 있으면 실수부와 허수부에 각각 적용되는 한계를 고려한다.
- 셀 참조와 범위 경계 처리에는 LET과 MAP이 들어간 수식이 표시될 수 있다. MAP을 지원하지 않는 기준 Excel에서는 원래 복소수 함수를 사용한다. 결과 셀이 인수에 들어가면 입력을 차단한다.

## 비교 방법과 한계

한국어 Excel 16.0.20729에서 [합성 사례 2,884건](../verification/office-oracle/xlsx-transform-baseline.json)의 원식과 갤러리 수식을 재계산했다. WASM과 비교하면 2,516건은 반환 문자열 또는 오류 코드가 정확히 일치한다. 나머지 368건은 과학적 표기법, 반올림 또는 0 근처의 작은 잔여값 차이가 있다. 예를 들어 IMTAN에 0.00000001을 넣으면 Excel은 `0.00000001`, WASM은 `1E-08`을 반환한다. 문자열 자체를 비교하는 수식에는 이 차이가 영향을 줄 수 있다.

[저장·재열기 테스트](../tests/xlsx/transform-functions.test.mjs)는 두 환경의 기대 문자열을 각각 고정한다. 차이가 있는 사례는 허수 단위가 일치해야 하며 실수부와 허수부 각각의 오차가 `max(1e-15, 1e-12 × max(|Excel 실수부|, |Excel 허수부|))` 이하여야 한다. 오류 코드에는 수치 허용 오차를 적용하지 않는다. 다른 Excel 빌드의 재계산 결과는 미확인이다.
