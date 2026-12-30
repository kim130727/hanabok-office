# XLSX 고급 금융 함수

수식 탭에서 **함수 모음 → 고급 금융**을 연다. 예를 들어 TBILLPRICE를 선택하고 `"2024-04-01", "2025-01-01", 5%`를 입력하면 액면 100당 가격은 약 96.18056이다. 결과 셀의 기존 표시 형식은 유지된다.

| 기능 | Microsoft 사용법 | 인수 | 결과 |
| --- | --- | --- | --- |
| XLSX-651 | [TBILLPRICE](https://support.microsoft.com/en-us/excel/functions/tbillprice-function) | 결제일, 만기일, 할인율 | 단기 국채의 액면 100당 가격을 구합니다. |
| XLSX-652 | [TBILLYIELD](https://support.microsoft.com/en-us/excel/functions/tbillyield-function) | 결제일, 만기일, 가격 | 단기 국채의 연 수익률을 구합니다. |
| XLSX-653 | [ODDFPRICE](https://support.microsoft.com/en-us/excel/functions/oddfprice-function) | 결제일, 만기일, 발행일, 첫 이자일, 이율, 수익률, 상환액, 연간 지급 횟수, [기준] | 첫 이자 기간이 불규칙한 채권의 액면 100당 가격을 구합니다. |
| XLSX-654 | [ODDFYIELD](https://support.microsoft.com/en-us/excel/functions/oddfyield-function) | 결제일, 만기일, 발행일, 첫 이자일, 이율, 가격, 상환액, 연간 지급 횟수, [기준] | 첫 이자 기간이 불규칙한 채권의 연 수익률을 구합니다. |
| XLSX-655 | [ODDLPRICE](https://support.microsoft.com/en-us/excel/functions/oddlprice-function) | 결제일, 만기일, 마지막 이자일, 이율, 수익률, 상환액, 연간 지급 횟수, [기준] | 마지막 이자 기간이 불규칙한 채권의 액면 100당 가격을 구합니다. |
| XLSX-656 | [ODDLYIELD](https://support.microsoft.com/en-us/excel/functions/oddlyield-function) | 결제일, 만기일, 마지막 이자일, 이율, 가격, 상환액, 연간 지급 횟수, [기준] | 마지막 이자 기간이 불규칙한 채권의 연 수익률을 구합니다. |
| XLSX-657 | [AMORDEGRC](https://support.microsoft.com/en-us/excel/functions/amordegrc-function) | 취득 원가, 구입일, 첫 결산일, 잔존 가치, 기간, 상각률, [기준] | 가속상각 계수를 적용해 회계 기간별 감가상각액을 구합니다. |
| XLSX-658 | [AMORLINC](https://support.microsoft.com/en-us/excel/functions/amorlinc-function) | 취득 원가, 구입일, 첫 결산일, 잔존 가치, 기간, 상각률, [기준] | 정액법으로 회계 기간별 감가상각액을 구합니다. |
| XLSX-659 | [DISC](https://support.microsoft.com/en-us/excel/functions/disc-function) | 결제일, 만기일, 가격, 상환액, [기준] | 가격이 상환액보다 높을 때 음수인 연 할인율을 구합니다. |
| XLSX-660 | [IRR](https://support.microsoft.com/en-us/excel/functions/irr-function) | 현금흐름 범위, [추정 이율] | 추정 이율을 바꿔 여러 내부수익률 중 하나를 찾습니다. |

## 입력과 결과 해석

- 날짜는 현재 시트의 셀, Excel 1900 날짜 체계의 일련번호 또는 큰따옴표로 감싼 날짜로 입력한다. 직접 입력한 날짜는 달력을 검사한 뒤 DATE로 저장한다. 이율은 `5%` 또는 `0.05`처럼 입력한다.
- 단기 국채 만기는 결제일부터 1년 이내다. 불규칙한 첫 이표를 계산할 때는 발행일, 결제일, 첫 이자일, 만기일이 순서대로 이어져야 한다. 첫 이자일은 만기일을 기준으로 계산한 지급 일정과 맞아야 한다. 불규칙한 마지막 이표는 마지막 이자일, 결제일, 만기일 순서로 계산한다.
- 채권의 연간 지급 횟수는 1, 2, 4다. 일수 기준은 0 미국 30/360(기본), 1 실제/실제, 2 실제/360, 3 실제/365, 4 유럽 30/360이다. 감가상각에는 기준 2를 사용하지 않는다. 자산 취득 후 첫 결산 기간 번호는 0이다.
- DISC에서 가격 102, 상환액 100을 입력하면 할인율은 음수다. 채권 가격 그룹의 DISC와 같은 계산식을 사용한다.
- IRR은 입력한 추정 이율에 따라 다른 해를 반환할 수 있다. A2, A3, A4에 각각 -100, 230, -132를 넣고 `A2:A4, 10%`와 `A2:A4, 20%`를 비교하면 10%와 20%의 두 해를 확인할 수 있다. 기본 추정 이율은 10%다. 현금흐름 범위는 최대 4,096셀이다.

## 계산과 검증

불규칙 이표의 단수 기간을 구할 때는 월말과 윤년을 고려한다. 긴 첫 이자 기간의 실제/360과 실제/365는 완전한 기간과 부분 기간을 구분한다. 마지막 이자 기간은 마지막 지급일을 기준으로 결제일까지의 경과분과 만기까지의 잔여분을 계산한다. 가속상각은 첫 기간을 일할 계산하고 잔여 내용연수에 따라 상각액을 조정한다. 보정 수식에는 LET을 사용하며 참조 셀을 변경하면 다시 계산한다.

[합성 사례 912건](../verification/office-oracle/xlsx-advanced-baseline.json)의 원식과 갤러리 수식을 한국어 Excel 16.0.20729로 재계산한다. [단위 테스트](../tests/xlsx/advanced-functions.test.mjs)는 WASM에서 저장 전후의 수식, 값, 오류 코드, 셀 수정과 덮어쓰기 보호를 확인한다. 검증 도구는 긴 수식이 엔진의 한 번에 입력 가능한 문자 수를 넘지 않도록 나누어 기록한다.

상대 오차 기준은 1e-12다. 반복 계산 결과가 이 기준을 넘는 ODDFYIELD 54건과 IRR 15건은 Excel과 WASM 값을 각각 기록했다. 최대 절대 차이는 각각 8.39e-11과 8.73e-13 미만이다. 다른 Excel 버전과 LET을 지원하지 않는 환경은 미확인이다.
