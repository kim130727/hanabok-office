# XLSX-671~680 공학 비트 연산

수식 탭의 **함수 모음 → 비트 연산**에서 함수를 선택하고 인수를 입력한다. 현재 시트의 단일 셀을 참조하면 셀 값이 바뀔 때 다시 계산한다. 아래 표에서 함수 이름을 누르면 Microsoft의 함수별 설명을 볼 수 있다.

| 기능 | 함수 | 인수 | 결과 |
| --- | --- | --- | --- |
| XLSX-671 | [OCT2BIN](https://support.microsoft.com/en-us/excel/functions/oct2bin-function) | 8진수, [자릿수] | 8진수를 2진수 문자열로 변환합니다. |
| XLSX-672 | [OCT2DEC](https://support.microsoft.com/en-us/excel/functions/oct2dec-function) | 8진수 | 8진수를 10진수로 변환합니다. |
| XLSX-673 | [OCT2HEX](https://support.microsoft.com/en-us/excel/functions/oct2hex-function) | 8진수, [자릿수] | 8진수를 16진수 문자열로 변환합니다. |
| XLSX-674 | [BITAND](https://support.microsoft.com/en-us/excel/functions/bitand-function) | 첫 번째 정수, 두 번째 정수 | 두 수의 같은 위치에서 두 비트가 모두 1이면 1을 남깁니다. |
| XLSX-675 | [BITOR](https://support.microsoft.com/en-us/excel/functions/bitor-function) | 첫 번째 정수, 두 번째 정수 | 두 수의 같은 위치에서 한 비트라도 1이면 1을 남깁니다. |
| XLSX-676 | [BITXOR](https://support.microsoft.com/en-us/excel/functions/bitxor-function) | 첫 번째 정수, 두 번째 정수 | 두 수의 같은 위치에서 두 비트가 다르면 1을 남깁니다. |
| XLSX-677 | [BITLSHIFT](https://support.microsoft.com/en-us/excel/functions/bitlshift-function) | 정수, 이동할 비트 수 | 지정한 비트 수만큼 왼쪽으로 이동합니다. |
| XLSX-678 | [BITRSHIFT](https://support.microsoft.com/en-us/excel/functions/bitrshift-function) | 정수, 이동할 비트 수 | 지정한 비트 수만큼 오른쪽으로 이동합니다. |
| XLSX-679 | [DELTA](https://support.microsoft.com/en-us/excel/functions/delta-function) | 숫자, [비교할 숫자] | 두 수가 같으면 1, 다르면 0을 반환합니다. |
| XLSX-680 | [GESTEP](https://support.microsoft.com/en-us/excel/functions/gestep-function) | 숫자, [기준값] | 숫자가 기준값 이상이면 1, 작으면 0을 반환합니다. |

## 8진수와 부호

- 0부터 7까지의 숫자를 최대 10자리까지 입력한다. 10자리의 최상위 비트가 1이면 30비트 2의 보수로 해석한다. `OCT2DEC("7777777777")`은 숫자 -1이다.
- 2진수와 16진수 결과는 문자열이다. `OCT2HEX("377",4)`는 앞자리 0을 채워 `00FF`가 된다. 음수 결과는 10자리다.
- `OCT2BIN`은 10진수로 -512부터 511까지만 변환한다. 8진수에 8이나 9가 들어가거나 결과를 표시할 자릿수가 부족하면 `#NUM!`이 나온다.

## 비트 연산과 비교

`BITAND(12,10)`은 8, `BITOR(12,10)`은 14, `BITXOR(12,10)`은 6이다. 피연산자는 0부터 281474976710655까지의 정수다. 이들 함수와 비트 이동 함수에서 TRUE는 1, FALSE는 0으로 계산한다. DELTA와 GESTEP은 두 번째 인수를 생략하면 0과 비교한다.

| 수식 | 한국어 Excel 16.0.20729 결과 | 확인한 동작 |
| --- | --- | --- |
| `BITRSHIFT(3,-4)` | 48 | 음수는 반대 방향으로 이동 |
| `BITLSHIFT(1,1.9)` | 2 | 이동량의 소수 부분을 버림 |
| `BITLSHIFT(1,47)` | 140737488355328 | 48번째 비트까지 유지 |
| `BITLSHIFT(1,48)` | `#NUM!` | 48비트 상한 초과 |
| `BITLSHIFT(1,49)` | 0 | 49~53비트 이동 시 0 |
| `BITLSHIFT(1,54)` | `#NUM!` | 이동량 범위 초과 |
| `BITLSHIFT(0,54)` | 0 | 피연산자가 0이면 그대로 유지 |

위 경계값은 해당 Excel 빌드의 실측 결과다. 일부 비트 연산에서는 논리값 변환, 오류 우선순위 및 이동 결과를 맞추기 위해 LET을 사용한다. 저장할 수식은 미리보기에서 확인할 수 있다. 다른 Excel 버전과 LET 미지원 환경에서의 재계산은 미확인이다.

## 검증

한국어 Excel에서 [합성 사례 2,276건](../verification/office-oracle/xlsx-bitwise-baseline.json)의 원식과 갤러리 수식을 다시 계산했다. [단위 테스트](../tests/xlsx/bitwise-functions.test.mjs)는 WASM 저장 전후 수식과 숫자, 문자열, 오류 코드를 정확히 대조한다. 참조 셀 변경, 기존 내용 교체 확인, 오래된 선택 상태와 직접 순환 참조 차단도 검사한다.
