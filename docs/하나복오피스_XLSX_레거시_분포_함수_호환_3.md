# XLSX-761~770 레거시 분포 함수 호환 3

수식 탭의 **함수 모음 → 레거시 분포 3**에서 함수를 선택한다. 각 항목에 대응하는 최신 함수와 인수 순서를 표시한다. 아래 함수명 링크는 Microsoft의 함수별 설명이다.

| 기능 | 레거시 함수 | 대응 함수 | 입력 순서 | 사례 수 |
| --- | --- | --- | --- | ---: |
| XLSX-761 | [NORMINV](https://support.microsoft.com/en-us/excel/functions/norminv-function) | NORM.INV | 확률, 평균, 표준편차 | 152 |
| XLSX-762 | [NORMSDIST](https://support.microsoft.com/en-us/excel/functions/normsdist-function) | NORM.S.DIST | 표준화 값 | 33 |
| XLSX-763 | [NORMSINV](https://support.microsoft.com/en-us/excel/functions/normsinv-function) | NORM.S.INV | 확률 | 19 |
| XLSX-764 | [POISSON](https://support.microsoft.com/en-us/excel/functions/poisson-function) | POISSON.DIST | 발생 횟수, 평균, 누적 | 492 |
| XLSX-765 | [TDIST](https://support.microsoft.com/en-us/excel/functions/tdist-function) | T.DIST.RT / T.DIST.2T | 값, 자유도, 꼬리 수 | 513 |
| XLSX-766 | [TINV](https://support.microsoft.com/en-us/excel/functions/tinv-function) | T.INV.2T | 양측 확률, 자유도 | 209 |
| XLSX-767 | [TTEST](https://support.microsoft.com/en-us/excel/functions/ttest-function) | T.TEST | 첫째 표본 범위, 둘째 표본 범위, 꼬리 수, 검정 유형 | 578 |
| XLSX-768 | [WEIBULL](https://support.microsoft.com/en-us/excel/functions/weibull-function) | WEIBULL.DIST | 값, 형상 α, 척도 β, 누적 | 360 |
| XLSX-769 | [ZTEST](https://support.microsoft.com/en-us/excel/functions/ztest-function) | Z.TEST | 표본 범위, 가설 평균, [모집단 표준편차] | 576 |
| XLSX-770 | [CEILING](https://support.microsoft.com/en-us/excel/functions/ceiling-function) | CEILING.MATH | 숫자, 배수 | 489 |

## 사용 예

- `NORMINV(50%,10,2)`는 평균이 10이고 표준편차가 2인 정규분포의 중앙값 10을 구한다.
- `TDIST(1,1,2)`는 자유도 1에서 양쪽 꼬리 확률 0.5를 구한다. 마지막 인수를 1로 바꾸면 오른쪽 꼬리 확률 0.25가 된다.
- `ZTEST(A2:A4,4)`는 모집단 표준편차를 생략하므로 표본 표준편차를 사용한다.
- `CEILING(-4.3,2)`의 결과는 -4이고 `CEILING(-4.3,-2)`의 결과는 -6이다. 양수에 음수 배수를 지정한 `CEILING(4.3,-2)`는 `#NUM!`이다. 기존 반올림 그룹의 명령 `xlsx.411`과 이번 그룹의 `xlsx.770`은 같은 함수로 계산한다.

## 계산과 저장

[합성 통합 문서](../verification/office-oracle/xlsx-historical-cases.mjs)의 F열은 원식, G열은 갤러리에서 넣은 수식, H열은 대응하는 최신 함수다. H열에서는 NORMSDIST에 해당하는 누적 인수를 TRUE로 지정하고 TDIST의 꼬리 수에 따라 두 함수를 구분한다. CEILING.MATH는 배수의 부호에 따라 정하는 반올림 방향과 레거시 입력 오류 조건을 반영한다.

한국어 Excel 16.0.20729와 WASM에서 원식 결과가 달랐던 272건을 아래와 같이 처리했다. 갤러리에서 새로 넣는 수식은 필요한 경우 조건식으로 레거시 함수를 감싸며, 참조한 셀을 편집하면 다시 계산한다. 기존 문서의 수식은 일괄 변경하지 않는다.

| 함수 | 차이 | 처리한 조건 |
| --- | ---: | --- |
| POISSON | 20 | 발생 횟수가 0 이상 1 미만이고 평균이 음수일 때 기준 Excel은 `EXP(-평균)`을 반환했다. 이 값은 1을 초과하므로 실제 확률 계산에는 음수 평균을 사용하지 않는다. |
| TINV | 16 | `TINV(0,1)`의 오류는 `#DIV/0!`이다. 1 초과 2 미만의 확률 p에는 기준 Excel의 동작을 재현하도록 `T.INV(1-p/2,자유도)`를 사용한다. |
| TTEST | 163 | 표본이 단일 셀이면 오류와 빈 셀을 먼저 검사한다. 크기가 다른 대응 표본은 `#N/A`가 된다. |
| WEIBULL | 8 | 형상과 척도가 양수이고 값이 0이면 기준 Excel에서 관측한 결과 0을 적용한다. |
| ZTEST | 49 | 평균과 표준편차 인수의 오류를 먼저 확인한다. 숫자가 하나뿐이면 표준편차를 지정해도 `#DIV/0!`이다. |
| CEILING | 16 | 음수와 소수 배수의 몫이 정수에서 상대 오차 3e-16 이내이면 원래 수를 유지한다. 예를 들어 `CEILING(-0.3,0.1)`은 -0.3이다. |

## 검증과 제한

- `verification/office-oracle/capture-xlsx-gallery.ps1 -Group historical`로 세 열을 한국어 Excel에서 재계산해 [기준값](../verification/office-oracle/xlsx-historical-baseline.json)과 대조했다. 3,421건 모두 Excel과 WASM 저장 전후의 갤러리 수식 결과가 일치했다. 숫자의 상대 허용 오차는 1e-12이며 오류 코드는 정확하게 비교했다.
- [단위 테스트](../tests/xlsx/historical-functions.test.mjs)는 인수와 참조 검사, 셀 수정 후 재계산, 기존 내용 보호와 재열기를 검증한다. [화면 테스트](../verification/xlsx/integer-functions.spec.mjs)는 키보드 이동, 좁은 화면, 수식과 결과·표시 형식 저장을 확인한다.
- 위의 예외 처리는 해당 Excel 빌드와 합성 사례에 근거한다. 다른 Excel 빌드와 Windows 설치판은 미확인이다.
