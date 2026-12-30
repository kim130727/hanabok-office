# XLSX-481~490 달력 함수

결과 셀을 선택한 뒤 **수식 → 함수 모음 → 달력**을 연다. 인수 입력란에는 괄호 안의 내용만 넣는다. 날짜와 시각은 숫자로 계산하고 선택한 셀의 기존 표시 형식을 유지한다. 예를 들어 2024년 2월 29일은 일련번호 45351이고 정오는 0.5다. 일반 형식에서 숫자가 보이면 원하는 날짜 또는 시간 형식을 적용한다. DATEVALUE와 TIMEVALUE에서 참조할 셀은 텍스트여야 한다. 예를 들어 셀에 `'12:00`처럼 앞에 작은따옴표를 넣으면 시각을 자동으로 숫자로 바꾸지 않는다. 이미 숫자인 날짜나 시각은 그대로 사용한다.

## 사용 예시

| ID | 함수 | 입력 | 한국어 Excel 1900 날짜 체계의 결과 |
| --- | --- | --- | --- |
| 481 | DATEVALUE | `"2024년 2월 29일"` | 45351 |
| 482 | TIMEVALUE | `"12:00"` | 0.5 |
| 483 | DAYS360 | `45351, 45382, TRUE` | 유럽식 31일, FALSE이면 미국식 30일 |
| 484 | WORKDAY.INTL | `45292, 5, "0000011", A1` | A1이 45293이면 45300(2024년 1월 9일) |
| 485 | NETWORKDAYS.INTL | `45292, 45298, , A1` | A1이 45293이면 4일 |
| 486 | ISOWEEKNUM | `"2021-01-01"` | 53주 |
| 487 | EDATE | `"2024-01-31", 1` | 45351(2월 29일) |
| 488 | EOMONTH | `"2024-01-31", 1` | 45351(2월 29일) |
| 489 | WEEKNUM | `44197, 1` | 1주, 방식 21이면 ISO 53주 |
| 490 | YEARFRAC | `45292, 45658, 1` | 1년 |

주말 인수는 번호 또는 월요일부터 일요일까지의 7자리 문자열이다. 1은 쉬는 날이고 0은 근무일이다. 번호 1과 `"0000011"`은 토요일과 일요일을 제외한다. 휴일만 지정하면 주말 번호 1을 사용한다. 휴일은 같은 시트에서 최대 4,096셀까지 입력한다. 근무일이 전혀 없는 주말 문자열은 WORKDAY.INTL에서 거부하고 NETWORKDAYS.INTL에서는 0을 반환한다.

WEEKNUM의 주차 방식 상수는 1, 2, 11~17, 21만 받는다. 그 밖의 번호는 Excel 버전별 동작을 가정하지 않고 입력 단계에서 거부한다. YEARFRAC의 기준은 0 미국식 30/360, 1 실제 일수/실제 연간 일수, 2 실제 일수/360, 3 실제 일수/365, 4 유럽식 30/360이다.

## 검증 범위와 한계

- 한국어 Windows Excel 16.0.20729에서 [363개 원식](../verification/office-oracle/xlsx-calendar-baseline.json)과 갤러리가 저장한 수식을 각각 재계산했다. 표시된 문자열과 숫자를 구분하기 위해 Value2와 오류명을 비교했다. WASM에서 계산하고 XLSX로 저장한 뒤 다시 열어 수식과 결과를 확인했다.
- 1900년 초기 일련번호와 윤년, 연초 ISO 주차, 2월 말일에서 시작하는 미국식 YEARFRAC, 역순 근무일, 휴일 범위, 날짜가 포함된 시각, 잘못된 날짜와 오류 전파를 포함한다. ISO 주차와 월말 경계 등 엔진별 차이는 갤러리에서 입력하는 수식에 보정한다. 기존 문서의 수식은 일괄 변환하지 않는다.
- 문자열은 연도 네 자리의 `"2024-02-29"`, 시각은 `"15:30"` 같은 입력을 권장한다. 날짜 문자열의 언어와 구분자, 생략된 연도, 범위를 넘는 분·초의 해석은 환경이나 상수·셀 참조에 따라 달라질 수 있다. 1904 날짜 체계와 다른 지역 설정은 검증하지 않았다.
- [기능 테스트](../tests/xlsx/calendar-functions.test.mjs)와 [화면 테스트](../verification/xlsx/integer-functions.spec.mjs)를 사용한다. Windows에서 `verification/office-oracle/capture-xlsx-gallery.ps1 -Group calendar`를 실행하면 합성 문서만 별도 Excel 세션에 읽기 전용으로 열어 비교한다.

Microsoft 함수별 참고 문서는 [DATEVALUE](https://support.microsoft.com/en-us/excel/functions/datevalue-function), [TIMEVALUE](https://support.microsoft.com/en-us/excel/functions/timevalue-function), [DAYS360](https://support.microsoft.com/en-us/excel/functions/days360-function), [WORKDAY.INTL](https://support.microsoft.com/en-us/excel/functions/workday-intl-function), [NETWORKDAYS.INTL](https://support.microsoft.com/en-us/excel/functions/networkdays-intl-function), [ISOWEEKNUM](https://support.microsoft.com/en-us/excel/functions/isoweeknum-function), [EDATE](https://support.microsoft.com/en-us/excel/functions/edate-function), [EOMONTH](https://support.microsoft.com/en-us/excel/functions/eomonth-function), [WEEKNUM](https://support.microsoft.com/en-us/excel/functions/weeknum-function), [YEARFRAC](https://support.microsoft.com/en-us/excel/functions/yearfrac-function)이다.
