# XLSX 채권 이표 함수

수식 탭의 **함수 모음 → 채권 이표**에서 함수를 선택한다. 날짜는 현재 시트의 셀, Excel 1900 날짜 체계의 일련번호, 또는 큰따옴표로 감싼 날짜로 입력한다. 예를 들어 `"2024-04-01", "2025-01-01", 2, 0`을 COUPNUM에 넣으면 2024년 7월과 2025년 1월의 두 차례 지급이 남아 결과는 2다.

| 기능 | Microsoft 사용법 | 인수 | 결과 |
| --- | --- | --- | --- |
| XLSX-641 | [YIELD](https://support.microsoft.com/en-us/excel/functions/yield-function) | 결제일, 만기일, 이율, 가격, 상환액, 연간 지급 횟수, [기준] | 정기 이자 지급 채권의 연 수익률을 구합니다. |
| XLSX-642 | [DURATION](https://support.microsoft.com/en-us/excel/functions/duration-function) | 결제일, 만기일, 이율, 수익률, 연간 지급 횟수, [기준] | 현금 흐름의 현재 가치로 가중한 평균 회수 기간(년)을 구합니다. |
| XLSX-643 | [MDURATION](https://support.microsoft.com/en-us/excel/functions/mduration-function) | 결제일, 만기일, 이율, 수익률, 연간 지급 횟수, [기준] | 채권의 수정 듀레이션(년)을 구합니다. |
| XLSX-644 | [COUPDAYBS](https://support.microsoft.com/en-us/excel/functions/coupdaybs-function) | 결제일, 만기일, 연간 지급 횟수, [기준] | 이자 기간 시작일부터 결제일까지의 일수를 구합니다. |
| XLSX-645 | [COUPDAYS](https://support.microsoft.com/en-us/excel/functions/coupdays-function) | 결제일, 만기일, 연간 지급 횟수, [기준] | 결제일이 속한 이자 기간의 일수를 구합니다. |
| XLSX-646 | [COUPDAYSNC](https://support.microsoft.com/en-us/excel/functions/coupdaysnc-function) | 결제일, 만기일, 연간 지급 횟수, [기준] | 결제일부터 다음 이자 지급일까지의 일수를 구합니다. |
| XLSX-647 | [COUPNCD](https://support.microsoft.com/en-us/excel/functions/coupncd-function) | 결제일, 만기일, 연간 지급 횟수, [기준] | 결제일 다음 이자 지급일의 일련번호를 구합니다. |
| XLSX-648 | [COUPNUM](https://support.microsoft.com/en-us/excel/functions/coupnum-function) | 결제일, 만기일, 연간 지급 횟수, [기준] | 결제일 이후 만기까지 남은 이자 지급 횟수를 구합니다. |
| XLSX-649 | [COUPPCD](https://support.microsoft.com/en-us/excel/functions/couppcd-function) | 결제일, 만기일, 연간 지급 횟수, [기준] | 결제일 또는 그 이전의 최근 이자 지급일을 일련번호로 구합니다. |
| XLSX-650 | [TBILLEQ](https://support.microsoft.com/en-us/excel/functions/tbilleq-function) | 결제일, 만기일, 할인율 | 단기 국채의 할인율을 채권 등가 수익률로 환산합니다. |

## 입력과 계산

- 연간 지급 횟수 1, 2, 4는 각각 매년, 반기, 분기 지급을 뜻한다. 기준은 0 미국 30/360(기본), 1 실제/실제, 2 실제/360, 3 실제/365, 4 유럽 30/360이다.
- 결제일은 만기일보다 앞서야 한다. 이율·수익률·할인율은 `5%`나 `0.05`로 입력한다. YIELD의 가격과 상환액은 액면 100당 금액이다. TBILLEQ는 만기가 1년 이내인 단기 국채에 쓴다.
- 날짜를 직접 입력하면 달력을 검사하고 DATE로 저장한다. COUPPCD와 COUPNCD는 일련번호를 반환한다. 기존 셀 표시 형식을 유지하므로 날짜로 보려면 날짜 서식을 적용한다.
- COUPDAYBS와 COUPDAYSNC는 2월 말과 31일 처리에 차이가 있어 일수 기준에 따라 경과 일수와 남은 일수를 각각 구한다. 듀레이션은 직전 이표일부터 계산한 기간에서 경과분을 차감한다.
- YIELD는 마지막 지급 기간에 단리로 계산한다. 여러 번의 지급이 남은 실제/360 및 실제/365 채권은 기본 수익률을 출발점으로 사용해 이자를 포함한 가격에 맞춰 뉴턴법으로 보정한다. TBILLEQ는 만기까지 366일인 경우 반기 복리를 적용한다.
- 보정이 필요한 수식은 LET을 사용한다. 셀 참조는 유지하며 기존 내용을 교체하려면 확인이 필요하다. 외부 문서 참조나 임의 수식은 인수로 받지 않는다.

## 검증과 제한

[합성 사례](../verification/office-oracle/xlsx-coupon-baseline.json) 1,315건의 Excel 원식과 갤러리 수식을 한국어 Excel 16.0.20729에서 다시 계산한다. [단위 테스트](../tests/xlsx/coupon-functions.test.mjs)에서는 WASM 계산, 저장 후 재열기, 인수 셀 변경과 오류 전파를 확인한다.

수치의 상대 오차 기준은 1e-12다. 같은 1년 만기 반기 지급 채권의 YIELD 6건은 Excel에서 0.07107228815118963, WASM에서 0.071072288179801로 계산되어 두 값을 별도로 기록했다. 다른 Excel 빌드와 LET을 지원하지 않는 환경은 검증하지 않았다.
