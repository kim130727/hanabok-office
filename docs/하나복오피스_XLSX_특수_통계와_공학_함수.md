# XLSX-721~730 특수 통계와 공학 함수

수식 탭에서 **함수 모음 → 특수 통계·공학**을 선택한다. 아래 함수명은 Microsoft의 각 함수 설명으로 연결된다.

| 기능 | 함수 | 인수 | 결과 |
| --- | --- | --- | --- |
| XLSX-721 | [DVAR](https://support.microsoft.com/en-us/excel/functions/dvar-function) | 데이터 범위, 필드, 조건 범위 | 조건에 맞는 숫자의 표본 분산을 구합니다. |
| XLSX-722 | [DVARP](https://support.microsoft.com/en-us/excel/functions/dvarp-function) | 데이터 범위, 필드, 조건 범위 | 조건에 맞는 숫자의 모집단 분산을 구합니다. |
| XLSX-723 | [ERF](https://support.microsoft.com/en-us/excel/functions/erf-function) | 하한, [상한] | 지정한 구간의 오차 함수 값을 구합니다. |
| XLSX-724 | [ERF.PRECISE](https://support.microsoft.com/en-us/excel/functions/erf-precise-function) | 값 x | 0에서 지정한 값까지의 오차 함수 값을 구합니다. |
| XLSX-725 | [ERFC](https://support.microsoft.com/en-us/excel/functions/erfc-function) | 값 x | 지정한 값에서 무한대까지의 여오차 함수 값을 구합니다. |
| XLSX-726 | [ERFC.PRECISE](https://support.microsoft.com/en-us/excel/functions/erfc-precise-function) | 값 x | 여오차 함수 값을 구합니다. |
| XLSX-727 | [FISHER](https://support.microsoft.com/en-us/excel/functions/fisher-function) | 상관계수 x | 상관계수를 피셔 변환합니다. |
| XLSX-728 | [FISHERINV](https://support.microsoft.com/en-us/excel/functions/fisherinv-function) | 변환값 y | 피셔 변환값에서 원래의 상관계수를 구합니다. |
| XLSX-729 | [PHI](https://support.microsoft.com/en-us/excel/functions/phi-function) | 표준화 값 x | 표준 정규분포의 확률 밀도를 구합니다. |
| XLSX-730 | [VARPA](https://support.microsoft.com/en-us/excel/functions/varpa-function) | 값 또는 범위 1~255개 | 논리값과 텍스트를 포함해 모집단 분산을 구합니다. |

## 입력과 결과

- A1:B4에 아래 자료를 넣고 D1에 ‘지역’, D2에 ‘서울’을 입력한다.

| 지역 | 수량 |
| --- | ---: |
| 서울 | 3 |
| 부산 | 4 |
| 서울 | 5 |

- `DVAR(A1:B4,"수량",D1:D2)`는 3과 5의 표본 분산 2를 반환한다. `DVARP(A1:B4,2,D1:D2)`는 같은 두 값의 모집단 분산 1을 반환한다. 조건을 부산으로 바꾸면 표본 분산은 `#DIV/0!`, 모집단 분산은 0이다. 필드와 조건을 입력하는 방법은 [데이터베이스 집계 함수](./하나복오피스_XLSX_데이터베이스_집계_함수.md)와 같다.
- `ERF(-1,1)`은 약 1.6854이다. 두 인수의 순서를 바꾸면 부호가 반대가 된다. `ERF(1)`과 `ERF.PRECISE(1)`은 약 0.8427이며 `ERFC(1)`과 `ERFC.PRECISE(1)`은 약 0.1573이다.
- `FISHER(0.5)`는 약 0.549306이다. 이 결과를 저장한 셀을 FISHERINV에 전달하면 0.5를 얻는다. FISHER는 −1과 1을 포함해 구간 밖의 값에 `#NUM!`을 반환한다.
- `PHI(0)`의 표준 정규 확률 밀도는 약 0.398942다. 누적확률이 필요하면 수식 탭의 NORM.S.DIST에 누적 옵션 TRUE를 사용한다.
- VARPA는 참조 범위에서 TRUE를 1, FALSE와 텍스트를 0으로 계산하고 빈 셀은 제외한다. 텍스트를 인수로 직접 넣으면 숫자 문자열은 숫자로 변환되며 변환할 수 없는 문자열은 `#VALUE!`가 된다.

## 호환성 및 검증

- [합성 사례](../verification/office-oracle/xlsx-extended-cases.mjs)와 [한국어 Excel 16.0.20729 기준값](../verification/office-oracle/xlsx-extended-baseline.json) 1,176건을 대조했다. 원식을 그대로 계산한 WASM 결과 중 오차 함수 12건, 피셔 변환과 역변환 9건이 Excel과 달랐다.
- 오차 함수 4종은 논리값을 숫자로 바꾸지 않고 `#VALUE!`로 처리한다. 피셔 변환과 역변환은 0 부근에서 Excel의 로그·지수식과 같은 순서로 계산한다. −1에 가까운 피셔 변환은 양수의 변환값에 반대 부호를 붙인다. 보정은 갤러리에서 입력하는 수식에만 적용하며 원본 셀 참조를 유지한다.
- `verification/office-oracle/capture-xlsx-gallery.ps1 -Group extended`로 Excel에서 원식과 갤러리 수식을 재계산했다. WASM의 저장 전후 결과를 비교해 오류 코드는 동일하고 숫자는 상대 허용 오차 1e-12 이내였다.
- [단위 테스트](../tests/xlsx/extended-functions.test.mjs)는 입력 오류, 원본 변경 시 재계산, 기존 값 보호와 재열기를 확인한다. [화면 테스트](../verification/xlsx/integer-functions.spec.mjs)는 키보드 탐색, 좁은 화면, 수식·표시 형식과 계산값 저장을 확인한다.
- 다른 Excel 빌드와 실제 Windows 설치판에서의 실행은 미확인이다.
