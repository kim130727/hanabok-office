# XLSX-621~630 금융 할인·감가상각

결과를 표시할 셀을 고르고 **수식 → 함수 모음 → 할인·감가상각**을 연다. 방향키로 함수를 바꾸고 인수를 입력한다. 셀에 저장할 수식이 길면 **저장할 수식 보기**를 펼쳐 확인할 수 있다.

## 함수와 인수

함수 이름은 Microsoft의 개별 함수 설명으로 연결된다. 예시의 금액과 이율은 검증용 가상 자료다.

| 기능 | 함수 | 인수 예시 | 계산 내용 |
| --- | --- | --- | --- |
| XLSX-621 | [XNPV](https://support.microsoft.com/en-us/excel/functions/xnpv-function) | `10%, A2:A4, B2:B4` | 날짜별 현금흐름의 순현재가치를 구합니다. |
| XLSX-622 | [XIRR](https://support.microsoft.com/en-us/excel/functions/xirr-function) | `A2:A4, B2:B4, 10%` | 날짜별 현금흐름의 내부수익률을 구합니다. |
| XLSX-623 | [MIRR](https://support.microsoft.com/en-us/excel/functions/mirr-function) | `A2:A4, 8%, 10%` | 자금 조달과 재투자 이율을 반영한 수정 내부수익률을 구합니다. |
| XLSX-624 | [SLN](https://support.microsoft.com/en-us/excel/functions/sln-function) | `1200, 200, 5` | 정액법으로 한 기간의 감가상각액을 구합니다. |
| XLSX-625 | [SYD](https://support.microsoft.com/en-us/excel/functions/syd-function) | `1200, 200, 5, 1` | 연수합계법으로 지정한 기간의 감가상각액을 구합니다. |
| XLSX-626 | [DB](https://support.microsoft.com/en-us/excel/functions/db-function) | `1200, 200, 5, 1, 6` | 고정 정률법으로 감가상각액을 구합니다. |
| XLSX-627 | [DDB](https://support.microsoft.com/en-us/excel/functions/ddb-function) | `1200, 200, 5, 1, 2` | 이중 체감법 또는 지정 배수로 감가상각액을 구합니다. |
| XLSX-628 | [VDB](https://support.microsoft.com/en-us/excel/functions/vdb-function) | `1200, 200, 5, 0, 2, 2, FALSE` | 지정한 구간의 감가상각액을 변동 체감법으로 구합니다. |
| XLSX-629 | [DOLLARDE](https://support.microsoft.com/en-us/excel/functions/dollarde-function) | `1.02, 16` | 분수로 표시한 가격을 십진수로 바꿉니다. |
| XLSX-630 | [DOLLARFR](https://support.microsoft.com/en-us/excel/functions/dollarfr-function) | `1.125, 16` | 십진수 가격을 분수 표시 가격으로 바꿉니다. |

## 현금흐름과 날짜

- XNPV와 XIRR에는 같은 수의 현금흐름과 날짜를 같은 순서로 입력한다. 날짜는 Excel의 날짜 일련번호를 담은 셀을 사용한다. 첫 날짜가 기준일이므로 이보다 앞선 날짜가 들어가면 #NUM!이 표시된다. 각 범위는 같은 시트에서 최대 4,096셀까지다.
- A2와 A3에 −1000, 1100을 입력하고 B2와 B3에 44000, 44365를 입력한다. 두 시점이 365일 차이이므로 `XNPV(10%,A2:A3,B2:B3)`의 결과는 반올림하면 0이다. `XIRR(A2:A3,B2:B3)`의 결과는 약 0.1이다. 이율 0.1은 10%를 의미한다.
- MIRR은 일정한 간격의 자료에 사용한다. 지출은 음수, 수입은 양수로 입력하고 거래가 없는 기간은 0을 넣는다. 조달 이율과 재투자 이율은 서로 다른 인수다.

## 상각 기간과 분수 가격

- SLN은 취득 원가에서 잔존 가치를 뺀 뒤 내용 연수로 나눈다. SYD, DB, DDB의 첫 기간 번호는 1이다. DB의 첫해 개월 수는 기본 12이며 첫해가 짧으면 마지막 기간에 남은 개월 수를 적용한다.
- VDB의 첫 기간은 0부터 1까지다. 배수와 전환 옵션을 모두 생략하면 배수 2를 사용하며 필요할 때 정액법으로 바뀐다. 마지막 인수가 TRUE이면 정액법으로 바뀌지 않는다. 배수 자리를 비우고 마지막 인수만 쓸 경우 기준 Excel은 빈 자리를 0으로 해석한다. 배수 2를 유지하려면 `VDB(1200,200,5,0,2,2,TRUE)`로 지정한다.
- 분모가 16이면 분수 표시 가격 1.02는 1과 2/16을 뜻한다. DOLLARDE는 이를 1.125로 바꾼다. 반대 방향에는 DOLLARFR를 사용한다. 분모가 0이면 #DIV/0!이 표시된다.

## 저장과 검증

함수 모음은 수식의 같은 시트 참조를 유지한다. 입력 셀을 직접 덮어쓰는 순환 참조는 차단하며 기존 값 교체에는 확인이 필요하다. 기준 Excel과 엔진의 처리 방식이 다른 경우 할인율과 날짜 오류, 음수 잔존 가치, 원가를 초과하는 잔존 가치와 부분 기간을 계산하는 수식을 조합한다. 기존 파일의 모든 수식을 일괄 변경하지 않는다.

한국어 Excel 16.0.20729에서 합성 자료 939건의 원식과 갤러리 수식 결과를 대조했다. 저장 전후 Rust·WASM 결과 중 908건은 상대 오차 1e-12 이내이거나 오류가 일치했다. 나머지 31건은 XIRR이며 기준을 완화하지 않고 서로 다른 실측값을 별도로 기록했다.

- 30건은 반복 계산 결과의 절대 차이가 0.00000002 미만이었다.
- 1건은 현금흐름 −1000, 1100, 250에 날짜 일련번호 1, 2, 3을 사용했다. Excel은 #NUM!을, 현재 WASM은 약 5.90×10⁴⁰을 반환했다. **매우 짧은 날짜 간격에서 큰 수익률이 나오면 날짜 단위와 기준 Excel의 재계산 결과를 확인한다.**

[Excel 및 WASM 실측값](../verification/office-oracle/xlsx-discount-baseline.json) · [재현용 자료](../verification/office-oracle/xlsx-discount-cases.mjs) · [계산·저장 테스트](../tests/xlsx/discount-functions.test.mjs) · [화면 테스트](../verification/xlsx/integer-functions.spec.mjs)
