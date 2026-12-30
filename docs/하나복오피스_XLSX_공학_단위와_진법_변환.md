# XLSX 공학 단위와 진법 변환

수식 탭에서 **함수 모음 → 단위·진법**을 열고 변환할 함수를 선택한다. `CONVERT`에 `2.5, "km", "m"`을 넣으면 2500이 된다. `DEC2HEX`에 `255, 4`를 넣으면 앞을 0으로 채운 문자열 `00FF`가 된다.

| 기능 | Microsoft 사용법 | 인수 | 결과 |
| --- | --- | --- | --- |
| XLSX-661 | [CONVERT](https://support.microsoft.com/en-us/excel/functions/convert-function) | 값, 원래 단위, 변환할 단위 | 서로 호환되는 단위 사이에서 값을 변환합니다. |
| XLSX-662 | [BIN2DEC](https://support.microsoft.com/en-us/excel/functions/bin2dec-function) | 2진수 | 2진수를 10진수 숫자로 변환합니다. |
| XLSX-663 | [BIN2HEX](https://support.microsoft.com/en-us/excel/functions/bin2hex-function) | 2진수, [자릿수] | 2진수를 16진수 문자열로 변환합니다. |
| XLSX-664 | [BIN2OCT](https://support.microsoft.com/en-us/excel/functions/bin2oct-function) | 2진수, [자릿수] | 2진수를 8진수 문자열로 변환합니다. |
| XLSX-665 | [DEC2BIN](https://support.microsoft.com/en-us/excel/functions/dec2bin-function) | 10진수, [자릿수] | 10진수를 2진수 문자열로 변환합니다. |
| XLSX-666 | [DEC2HEX](https://support.microsoft.com/en-us/excel/functions/dec2hex-function) | 10진수, [자릿수] | 10진수를 16진수 문자열로 변환합니다. |
| XLSX-667 | [DEC2OCT](https://support.microsoft.com/en-us/excel/functions/dec2oct-function) | 10진수, [자릿수] | 10진수를 8진수 문자열로 변환합니다. |
| XLSX-668 | [HEX2BIN](https://support.microsoft.com/en-us/excel/functions/hex2bin-function) | 16진수, [자릿수] | 16진수를 2진수 문자열로 변환합니다. |
| XLSX-669 | [HEX2DEC](https://support.microsoft.com/en-us/excel/functions/hex2dec-function) | 16진수 | 16진수를 10진수 숫자로 변환합니다. |
| XLSX-670 | [HEX2OCT](https://support.microsoft.com/en-us/excel/functions/hex2oct-function) | 16진수, [자릿수] | 16진수를 8진수 문자열로 변환합니다. |

## 단위 지정

단위 기호는 큰따옴표로 묶거나 현재 시트의 셀 주소로 지정한다. 예를 들어 A2에 1, B2에 kWh, C2에 J를 넣고 인수로 `A2, B2, C2`를 지정하면 3,600,000이 된다. 같은 셀을 계속 참조하므로 B2와 C2를 바꾸면 결과도 달라진다.

- 단위의 대소문자를 구분한다. `"Pica"`와 `"pica"`는 크기가 다르다. `"Mibyte"`는 1,048,576바이트, `"Mbyte"`는 1,000,000바이트다.
- 접두어는 적용 가능한 단위에서 사용한다. `"cm^2"`에서 `"m2"`로 변환하면 배율은 0.0001이다. `"kft"`처럼 지원하지 않는 조합이나 길이와 시간 등 서로 다른 종류의 단위를 입력하면 #N/A가 나온다.
- 직접 입력한 단위에는 짧은 기본 수식을 우선 사용한다. 엔진에서 지원하지 않는 단위의 환산 계수 또는 단위 참조용 표가 필요한 경우 저장할 수식을 펼쳐 확인할 수 있다. 이때 사용되는 LET과 IFNA의 지원 여부는 Excel 버전에 따라 다르다.

## 진법과 부호

| 함수 | 10진수 입력 범위 |
| --- | --- |
| DEC2BIN | -512 ~ 511 |
| DEC2HEX | -549755813888 ~ 549755813887 |
| DEC2OCT | -536870912 ~ 536870911 |

- 16진수는 `"FF"`처럼 입력한다. 셀 주소와 구분하려면 큰따옴표를 사용한다. 2진수와 16진수 입력은 최대 10자리다. 10자리의 최상위 비트가 1이면 음수로 해석한다.
- 10진수로 변환한 결과는 숫자다. 다른 진법으로 변환한 결과는 문자열이며, 양수의 자릿수는 1~10 중 선택한다. 자릿수가 부족하거나 범위를 벗어나면 #NUM!이 나온다.
- 음수 결과는 2의 보수로 표시한다. 예를 들어 `DEC2HEX(-1)`의 결과는 `FFFFFFFFFF`다. 유효한 자릿수를 지정해도 음수 결과는 10자리를 사용한다.

## 검증

한국어 Excel 16.0.20729에서 [합성 사례 1,396건](../verification/office-oracle/xlsx-engineering-baseline.json)의 원식과 저장 수식을 다시 계산했다. [단위 테스트](../tests/xlsx/engineering-functions.test.mjs)는 WASM에서 저장 전과 재열기 후 수식과 결과를 확인한다. 숫자는 상대 오차 1e-12 이내, 문자열과 오류 코드는 정확한 일치를 요구한다. 단위 기호를 직접 입력한 사례 중 428건은 같은 수식이 참조하는 셀의 값과 단위를 바꾸어 다시 비교한다. 검증 범위는 위 Excel 버전과 기록된 단위 조합으로 한정한다.
