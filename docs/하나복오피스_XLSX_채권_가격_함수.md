# XLSX-631~640 채권 가격 함수

결과를 표시할 셀에서 **수식 → 함수 모음 → 채권 가격**을 연다. 방향키로 함수를 선택하고 인수를 수정한다. 긴 수식은 **저장할 수식 보기**를 펼쳐 확인한다. 다음 예시는 동작을 검증하기 위한 가상 자료다. 함수 이름을 누르면 Microsoft의 해당 함수 설명으로 이동한다.

## 함수별 입력 예시

| 기능 | 함수 | 인수 | 계산 내용 |
| --- | --- | --- | --- |
| XLSX-631 | [ACCRINT](https://support.microsoft.com/en-us/excel/functions/accrint-function) | `"2024-01-01", "2024-07-01", "2024-04-01", 5%, 1000, 2, 0` | 정기 이자 지급 채권의 미수 이자를 구합니다. |
| XLSX-632 | [ACCRINTM](https://support.microsoft.com/en-us/excel/functions/accrintm-function) | `"2024-01-01", "2024-07-01", 5%, 1000, 0` | 만기 일시 지급 채권의 미수 이자를 구합니다. |
| XLSX-633 | [DISC](https://support.microsoft.com/en-us/excel/functions/disc-function) | `"2024-01-01", "2025-01-01", 98, 100, 0` | 할인 증권의 연 할인율을 구합니다. |
| XLSX-634 | [INTRATE](https://support.microsoft.com/en-us/excel/functions/intrate-function) | `"2024-01-01", "2025-01-01", 98, 100, 0` | 만기 일시 지급 증권의 연 이율을 구합니다. |
| XLSX-635 | [PRICEDISC](https://support.microsoft.com/en-us/excel/functions/pricedisc-function) | `"2024-01-01", "2025-01-01", 5%, 100, 0` | 할인 증권의 액면 100당 가격을 구합니다. |
| XLSX-636 | [PRICEMAT](https://support.microsoft.com/en-us/excel/functions/pricemat-function) | `"2024-04-01", "2025-01-01", "2024-01-01", 5%, 4%, 0` | 만기 이자 지급 증권의 액면 100당 가격을 구합니다. |
| XLSX-637 | [RECEIVED](https://support.microsoft.com/en-us/excel/functions/received-function) | `"2024-01-01", "2025-01-01", 950, 5%, 0` | 할인 증권의 만기 수령액을 구합니다. |
| XLSX-638 | [YIELDDISC](https://support.microsoft.com/en-us/excel/functions/yielddisc-function) | `"2024-01-01", "2025-01-01", 98, 100, 0` | 할인 증권의 연 수익률을 구합니다. |
| XLSX-639 | [YIELDMAT](https://support.microsoft.com/en-us/excel/functions/yieldmat-function) | `"2024-04-01", "2025-01-01", "2024-01-01", 5%, 98, 0` | 만기 이자 지급 증권의 연 수익률을 구합니다. |
| XLSX-640 | [PRICE](https://support.microsoft.com/en-us/excel/functions/price-function) | `"2024-04-01", "2025-01-01", 5%, 4%, 100, 2, 0` | 정기 이자 지급 채권의 액면 100당 가격을 구합니다. |

## 날짜와 이율

- 날짜에는 현재 시트의 단일 셀, Excel 날짜 일련번호 또는 큰따옴표로 감싼 `"2024-02-29"` 형식을 쓴다. 직접 쓴 날짜는 달력상 유효한지 검사한 뒤 `DATE(2024,2,29)`로 저장한다. `"2023-02-29"`처럼 존재하지 않는 날짜는 입력 단계에서 차단한다.
- 이율, 할인율, 수익률은 5% 또는 0.05처럼 입력한다. 액면가, 매입 가격, 상환액에는 숫자나 참조 셀을 사용한다. 계산 결과가 이율인 셀은 필요에 따라 백분율 서식을 적용한다.
- DISC, INTRATE, PRICEDISC, PRICEMAT, RECEIVED, YIELDDISC, YIELDMAT, PRICE는 결제일을 먼저, 만기일을 다음에 입력한다. 만기일이 결제일보다 늦어야 한다. PRICEMAT과 YIELDMAT에서는 세 번째 인수가 발행일이다.

## 일수 기준과 지급 주기

| 기준 | 계산 방식 |
| --- | --- |
| 0 또는 생략 | 미국식 30/360 |
| 1 | 실제 경과 일수 / 실제 연간 일수 |
| 2 | 실제 경과 일수 / 360 |
| 3 | 실제 경과 일수 / 365 |
| 4 | 유럽식 30/360 |

예를 들어 2024년 1월 1일부터 2025년 1월 1일까지 상환액 100, 연 할인율 5%인 할인 증권에서 PRICEDISC는 기준 0이면 95, 기준 2이면 약 94.91667을 반환한다. 기준 2에서는 윤년의 366일을 360으로 나눈 기간을 적용한다.

- ACCRINT와 PRICE의 연간 지급 횟수는 1(매년), 2(반기), 4(분기)다. ACCRINT는 발행일, 첫 이자일, 결제일 순서로 입력한다. 계산 방식은 생략하거나 TRUE, FALSE 또는 셀로 지정한다. 첫 이자일이 지난 경우의 계산 방식에 따라 부분 기간과 완전한 지급 기간의 반영이 달라진다.
- ACCRINT에서 액면가를 건너뛰려면 `ACCRINT(45292,45474,45383,5%,,2)`처럼 입력한다. ACCRINTM은 갤러리에서 발행일, 결제일, 이율만 입력해도 된다. 기준 Excel이 3인수 ACCRINTM 수식이 있는 통합 문서를 열지 못해 저장 시 생략한 액면가를 1000으로 명시한다.
- PRICE는 마지막 이자 지급 한 번만 남으면 단리로 할인한다. 그보다 지급 횟수가 많이 남은 경우 정기 이자와 상환액의 현재가치를 계산한다.

## 저장과 검증 범위

같은 시트의 참조 셀을 변경하면 수식을 다시 계산한다. 결과 셀 자체의 참조, 범위, 외부 시트와 임의 수식 입력은 차단한다. 기존 값 교체에는 확인이 필요하다. 함수 모음에서 입력하는 수식에는 월말 일수, 부분 이자 기간과 만기 직전 단리 계산을 보완하기 위해 LET, YEARFRAC, 이표 관련 함수 등이 포함될 수 있다. 검증한 기준 환경은 한국어 Excel 16.0.20729와 현재 고정된 Rust·WASM 엔진이다. LET 미지원 버전의 Excel은 검증하지 않았다.

합성 자료 948건에서 Excel의 원식 및 갤러리 수식을 비교한 후 WASM에서 저장 전후의 값과 오류를 대조했다. 숫자는 상대 오차 1e-12 이내, 오류는 문자열 일치를 기준으로 삼았다. 1900 날짜 체계에서 윤년, 2월 말일과 31일, 같은 결제일과 만기일, 잘못된 이율과 지급 횟수, 참조 셀 변경을 포함했다.

[Excel 실측값](../verification/office-oracle/xlsx-bond-baseline.json) · [재현용 자료](../verification/office-oracle/xlsx-bond-cases.mjs) · [단위 테스트](../tests/xlsx/bond-functions.test.mjs) · [화면 테스트](../verification/xlsx/integer-functions.spec.mjs)
