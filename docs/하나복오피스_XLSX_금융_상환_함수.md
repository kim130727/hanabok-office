# XLSX-611~620 금융 상환 함수

입력할 셀을 선택하고 **수식 → 함수 모음 → 금융 상환**을 연다. 방향키로 함수를 바꾸고 인수를 수정한다. 저장할 수식을 확인한 뒤 **수식 넣기**를 누른다.

## 함수별 입력 예시

함수 이름은 Microsoft의 개별 함수 설명으로 연결된다. 아래 예시는 계산 동작을 확인하기 위한 가상 수치다.

| 기능 | 함수 | 인수 예시 | 결과 |
| --- | --- | --- | --- |
| XLSX-611 | [IPMT](https://support.microsoft.com/en-us/excel/functions/ipmt-function) | `1%, 1, 12, 1200` | 정액 상환액 중 해당 회차의 이자를 구합니다. |
| XLSX-612 | [PPMT](https://support.microsoft.com/en-us/excel/functions/ppmt-function) | `1%, 1, 12, 1200` | 정액 상환액 중 해당 회차의 원금을 구합니다. |
| XLSX-613 | [CUMIPMT](https://support.microsoft.com/en-us/excel/functions/cumipmt-function) | `1%, 12, 1200, 1, 6, 0` | 지정한 회차 구간의 이자 합계를 구합니다. |
| XLSX-614 | [CUMPRINC](https://support.microsoft.com/en-us/excel/functions/cumprinc-function) | `1%, 12, 1200, 1, 6, 0` | 지정한 회차 구간의 원금 상환 합계를 구합니다. |
| XLSX-615 | [ISPMT](https://support.microsoft.com/en-us/excel/functions/ispmt-function) | `1%, 0, 12, 1200` | 원금 균등 상환에서 해당 기간의 이자를 구합니다. |
| XLSX-616 | [FVSCHEDULE](https://support.microsoft.com/en-us/excel/functions/fvschedule-function) | `1000, B2:B4` | 기간마다 다른 이율을 적용해 미래가치를 구합니다. |
| XLSX-617 | [EFFECT](https://support.microsoft.com/en-us/excel/functions/effect-function) | `12%, 12` | 명목 연이율에서 실효 연이율을 구합니다. |
| XLSX-618 | [NOMINAL](https://support.microsoft.com/en-us/excel/functions/nominal-function) | `12%, 12` | 실효 연이율에서 명목 연이율을 구합니다. |
| XLSX-619 | [PDURATION](https://support.microsoft.com/en-us/excel/functions/pduration-function) | `5%, 1000, 1500` | 목표 금액에 도달하는 데 필요한 기간을 구합니다. |
| XLSX-620 | [RRI](https://support.microsoft.com/en-us/excel/functions/rri-function) | `5, 1000, 1500` | 현재가치와 미래가치로 기간당 복리 수익률을 구합니다. |

## 기간과 부호 확인

- 기간 이율과 상환 회차의 단위를 맞춘다. 예를 들어 연 12%를 12회로 나누는 월 상환 예시에서는 `12%/12` 또는 `1%`를 쓴다. A5에 연이율이 있으면 `A5/12`로 입력해 참조를 유지한다. 이율을 나누는 수는 양의 정수 리터럴만 지원한다.
- `IPMT(12%/12,1,12,1200)`은 기말 지급 첫 회 이자 −12를 구한다. 같은 인수로 PPMT를 계산하면 원금 상환분은 약 −94.61855다. 원금 수령을 양수로 적었으므로 상환하는 두 금액은 음수다. 두 값을 더하면 해당 회차에 지급하는 총액이 된다.
- IPMT와 PPMT의 회차는 1부터 시작한다. 지급 시점 0은 기말, 1은 기초다. `IPMT(1%,1,12,1200,,1)`처럼 미래가치를 생략하고 기초 지급을 지정하면 첫 회 이자는 0이다. 원금을 균등하게 갚는 ISPMT의 첫 기간 번호는 0이다.
- CUMIPMT와 CUMPRINC는 시작과 종료 회차를 모두 포함한다. 기말 지급으로 1회부터 12회까지 상환하는 `CUMPRINC(1%,12,1200,1,12,0)`의 결과는 −1200이다. 지급 시점에는 0 또는 1을 넣는다.
- FVSCHEDULE은 같은 시트의 이율표를 최대 4,096셀까지 참조한다. 빈 셀은 0%로 처리한다. 예를 들어 B2부터 B4까지 1%, 2%, −1%를 적으면 원금 1000의 미래가치는 1019.898이다.
- EFFECT와 NOMINAL의 연간 복리 횟수는 정수 부분을 사용한다. 반환 이율 0.12는 12%를 뜻한다. PDURATION의 반환 단위는 입력한 이율의 기간이며 RRI는 기간당 수익률을 반환한다.

## 호환성 및 검증 범위

기존 Rust·WASM 계산 엔진과 갤러리의 셀 편집 흐름을 유지한다. 입력 셀을 직접 참조하는 수식은 거부하고 기존 셀 내용은 교체를 확인한 뒤에만 변경한다. 일반적인 숫자 입력은 원식으로 저장한다. 갤러리에서 다음의 엔진 차이를 처리하며, 이미 저장된 임의의 수식을 일괄 수정하지 않는다.

- CUMIPMT와 CUMPRINC에 논리형 지급 시점을 전달하면 Excel에서 #VALUE!이 발생한다. 논리값을 받거나 지급 시점 셀을 참조할 때 ISLOGICAL로 확인해 숫자 0·1과 구분한다.
- RRI는 두 금액이 모두 음수이면 두 절댓값의 비율로 수익률을 구한다. 현재가치가 음수이고 미래가치가 0이면 −1, 기간이 양수이고 두 금액이 모두 0이면 0이다. 원본 셀의 부호가 바뀌어도 다시 계산하도록 참조를 유지한다.

한국어 Excel 16.0.20729에서 합성 자료의 원식과 갤러리 수식 600건을 비교한다. 수치 기준은 상대 오차 1e-12 이내이며 오류 문자열도 일치해야 한다. 빈 셀, 오류 셀, 양수와 음수, 기초와 기말, 회차 범위, 연간 횟수의 소수부를 포함한다.

- [Excel 실측 자료](../verification/office-oracle/xlsx-repayment-baseline.json)와 [통합 문서 생성 코드](../verification/office-oracle/xlsx-repayment-cases.mjs)
- [저장·재계산 테스트](../tests/xlsx/repayment-functions.test.mjs)와 [갤러리 화면 테스트](../verification/xlsx/integer-functions.spec.mjs)
