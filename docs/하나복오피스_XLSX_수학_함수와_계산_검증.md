# XLSX 수학 함수와 Excel 계산 비교

## 셀에 수식 넣기

1. 결과를 넣을 셀을 선택하고 **수식 → 함수 → 수학 함수**를 연다. 선택 영역이 여러 셀이라면 작업창 상단의 시트 이름과 결과 셀 주소를 먼저 확인한다. 입력 대상은 선택을 시작한 한 셀이다.
2. 함수 이름을 선택하거나 방향키로 이동한다. 함수를 바꾸면 예시 인수가 다시 채워진다. 필요에 맞게 인수를 수정하고 수식 미리보기를 확인한다.
3. 기존 값이나 수식이 있으면 **기존 내용 바꾸기**를 선택한다. **수식 넣기**를 누르면 선택한 셀에 수식이 들어가고 해당 셀의 표시 형식으로 계산 결과가 나타난다. 취소하거나 Esc를 누르면 입력 전 작업창을 닫을 수 있다.

인수는 쉼표로 구분한다. 같은 시트의 A1 주소, 절대 참조, 사각형 범위, 숫자, 논리값, 쉼표나 따옴표를 포함하지 않은 따옴표 문자열을 받는다. 숫자 상수는 유효 숫자 15자리까지 허용한다. 복합 수식과 시트 간 참조는 기존 수식 입력줄을 이용한다. 빈 인수와 잘못된 주소, 결과 셀을 직접 참조하는 수식은 갤러리에서 차단한다. 엔진이 반환한 계산 오류는 셀에 표시한다.

## 지원 함수

열의 링크는 각 함수에 대한 Microsoft 지원 문서다. 예제 데이터는 A1:A3에 3, 4, 5를, B1:B3에 1, 2, 3을 사용한다.

| 기능 | 함수 | 계산 | 예제 | Excel 비교 건수 |
| --- | --- | --- | --- | ---: |
| XLSX-401 | [SUMSQ](https://support.microsoft.com/en-us/excel/functions/sumsq-function) | 여러 인수의 제곱 합 | `=SUMSQ(3,4)` | 5 |
| XLSX-402 | [SUMX2MY2](https://support.microsoft.com/en-us/excel/functions/sumx2my2-function) | 두 범위의 각 제곱 차의 합 | `=SUMX2MY2(A1:A3,B1:B3)` | 4 |
| XLSX-403 | [SUMX2PY2](https://support.microsoft.com/en-us/excel/functions/sumx2py2-function) | 두 범위의 각 제곱 합의 합 | `=SUMX2PY2(A1:A3,B1:B3)` | 4 |
| XLSX-404 | [SUMXMY2](https://support.microsoft.com/en-us/excel/functions/sumxmy2-function) | 두 범위의 각 차를 제곱한 합 | `=SUMXMY2(A1:A3,B1:B3)` | 4 |
| XLSX-405 | [GCD](https://support.microsoft.com/en-us/excel/functions/gcd-function) | 최대공약수 | `=GCD(12,18,30)` | 7 |
| XLSX-406 | [LCM](https://support.microsoft.com/en-us/excel/functions/lcm-function) | 최소공배수 | `=LCM(4,6,10)` | 7 |
| XLSX-407 | [QUOTIENT](https://support.microsoft.com/en-us/excel/functions/quotient-function) | 나눗셈 몫의 정수 부분 | `=QUOTIENT(-7,3)` | 5 |
| XLSX-408 | [SIGN](https://support.microsoft.com/en-us/excel/functions/sign-function) | 수의 부호 | `=SIGN(-3.2)` | 5 |
| XLSX-409 | [EVEN](https://support.microsoft.com/en-us/excel/functions/even-function) | 0에서 멀어지는 방향의 짝수 | `=EVEN(3.1)` | 5 |
| XLSX-410 | [ODD](https://support.microsoft.com/en-us/excel/functions/odd-function) | 0에서 멀어지는 방향의 홀수 | `=ODD(-2.1)` | 5 |

## 계산과 저장 검증

기존 BetterOffice XLSX 0.6.1의 Rust·WASM에서 계산한다. 갤러리는 선택을 읽은 시점의 통합 문서 버전과 셀 내용을 함께 확인해 `setFormulas` 한 건을 적용한다. 잠긴 셀, 읽기 전용, 다른 편집으로 버전이 달라진 경우에는 변경하지 않는다.

- [검사 데이터](../verification/office-oracle/xlsx-integer-cases.mjs)는 숫자·텍스트·논리값·오류가 섞인 참조와 길이가 다른 범위, 0, 음수와 소수 절삭, 형 변환, 0으로 나누기 등을 포함한다.
- [Excel 기준 결과](../verification/office-oracle/xlsx-integer-baseline.json)는 Excel 16.0.20729.20116에서 시험용 통합 문서만 읽기 전용으로 열고 전체 재계산해 수집했다. 총 51건의 값 또는 오류가 일치했다. Excel은 GCD와 LCM의 입력 상수 `9007199254740992`를 `9007199254740990`으로 표시했다. 두 건은 수식 표기 차이가 있어 원래 수식과 Excel 수식을 함께 기록했다. 전체 함수 호환성 인증으로 승격하지 않았다.
- [자동 검사](../tests/xlsx/integer-functions.test.mjs)는 저장된 워크시트의 수식과 계산 캐시, WASM 재열기 결과를 확인한다. `npm run test:xlsx`는 웹과 데스크톱 미리보기에서 키보드, 좁은 화면, 선택·권한, 기존 값 확인, 저장과 재열기를 검증한다.
- 실제 Excel에서 재측정할 때는 Windows 프로젝트 루트에서 `& .\verification\office-oracle\capture-xlsx-integer.ps1`을 실행한다. 새 시험 파일과 측정 결과는 `node_modules/.cache/hanabok-xlsx-401*`에만 쓴다. 기존 기준 결과는 자동으로 덮어쓰지 않는다.
