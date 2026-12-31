# XLSX-741~750 레거시 분포 함수 호환 1

수식 탭의 **함수 모음 → 레거시 분포 1**에서 선택한다. 레거시 함수명은 Microsoft의 함수 설명으로 연결된다.

| 기능 | 레거시 함수 | 대응 함수 | 입력 순서 | 사례 수 |
| --- | --- | --- | --- | ---: |
| XLSX-741 | [BETADIST](https://support.microsoft.com/en-us/excel/functions/betadist-function) | BETA.DIST | 값, α, β, [하한], [상한] | 206 |
| XLSX-742 | [BETAINV](https://support.microsoft.com/en-us/excel/functions/betainv-function) | BETA.INV | 확률, α, β, [하한], [상한] | 206 |
| XLSX-743 | [BINOMDIST](https://support.microsoft.com/en-us/excel/functions/binomdist-function) | BINOM.DIST | 성공 횟수, 시행 횟수, 성공 확률, 누적 | 210 |
| XLSX-744 | [CHIDIST](https://support.microsoft.com/en-us/excel/functions/chidist-function) | CHISQ.DIST.RT | 값, 자유도 | 130 |
| XLSX-745 | [CHIINV](https://support.microsoft.com/en-us/excel/functions/chiinv-function) | CHISQ.INV.RT | 오른쪽 꼬리 확률, 자유도 | 150 |
| XLSX-746 | [CHITEST](https://support.microsoft.com/en-us/excel/functions/chitest-function) | CHISQ.TEST | 관측도수 범위, 기대도수 범위 | 188 |
| XLSX-747 | [CONFIDENCE](https://support.microsoft.com/en-us/excel/functions/confidence-function) | CONFIDENCE.NORM | 유의수준, 모집단 표준편차, 표본 크기 | 150 |
| XLSX-748 | [COVAR](https://support.microsoft.com/en-us/excel/functions/covar-function) | COVARIANCE.P | 첫째 범위, 둘째 범위 | 188 |
| XLSX-749 | [CRITBINOM](https://support.microsoft.com/en-us/excel/functions/critbinom-function) | BINOM.INV | 시행 횟수, 성공 확률, 기준 확률 | 416 |
| XLSX-750 | [EXPONDIST](https://support.microsoft.com/en-us/excel/functions/expondist-function) | EXPON.DIST | 값, 발생률 λ, 누적 | 194 |

## 입력 예시와 경계값

- `BETADIST(2,1,1,,4)`는 0부터 4까지의 구간에서 2에 해당하는 누적확률 0.5를 구한다. 현대 함수로 비교할 때는 `BETA.DIST(2,1,1,TRUE,,4)`처럼 네 번째에 TRUE를 넣는다. `BETAINV(50%,1,1,,4)`는 역으로 약 2를 반환한다. 확률이 0이나 1이면 `#NUM!`이다.
- `BINOMDIST(2,5,50%,FALSE)`는 다섯 번 중 정확히 두 번 성공할 확률 0.3125를 구한다. 마지막 인수를 TRUE로 바꾸면 두 번 이하의 누적확률을 구한다.
- `CHIDIST(2,2)`는 자유도 2인 카이제곱분포의 오른쪽 꼬리 확률을 구한다. `CHIINV(5%,2)`는 그 확률이 5%가 되는 값 약 5.99146을 반환한다.
- `CHITEST(A2:A4,B2:B4)`는 관측도수와 기대도수를 검정한다. `COVAR(A2:A4,B2:B4)`는 대응하는 관측값의 모집단 공분산을 구한다. 단일 셀 인수가 비어 있으면 `#VALUE!`를 표시하고 오류가 있으면 해당 오류를 전달한다.
- `CONFIDENCE(5%,2,25)`는 모집단 표준편차 2, 표본 크기 25에서 95% 신뢰구간의 반폭 약 0.784를 반환한다.
- `CRITBINOM(10,50%,95%)`는 누적확률 95%에 도달하는 최소 성공 횟수 8을 구한다. 기준 확률이 누적확률과 일치하는 경우에는 아래 차이를 확인한다.
- `EXPONDIST(1,2,TRUE)`는 발생률이 2인 지수분포의 누적확률 약 0.86466을 구한다. FALSE는 확률밀도를 구한다.

## 검증 방법과 남은 차이

[합성 통합 문서](../verification/office-oracle/xlsx-classic-cases.mjs)의 F열은 레거시 원식, G열은 갤러리 수식, H열은 현대 함수다. `verification/office-oracle/capture-xlsx-gallery.ps1 -Group classic`으로 한국어 Excel 16.0.20729에서 세 열을 재계산했다. [기준값](../verification/office-oracle/xlsx-classic-baseline.json) 2,038건에서 Excel 세 열의 값이 일치했다. 숫자의 상대 허용 오차는 1e-12이며 오류 코드는 정확하게 대조한다.

WASM 원식은 257건에서 Excel과 달랐다. 갤러리 삽입 시 베타 역함수와 이항분포의 경계값, 검정·공분산의 빈 셀과 오류 처리를 보정해 229건이 일치했다. 기존 파일의 수식은 일괄 변환하지 않는다.

보정 후 WASM에서 2,010건은 Excel과 일치했다. 나머지 28건은 CRITBINOM의 정수 결과가 1만큼 달랐다. 예를 들어 `CRITBINOM(5,0.5,0.5)`는 Excel에서 3, WASM에서 2이고 `CRITBINOM(201,0.5,0.5)`는 각각 100과 101이다. 이 경우 Excel에서 재계산하면 표시값이 달라질 수 있다. 허용 오차를 넓히지 않고 해당 28건의 두 결과를 각각 고정해 저장 전후에 확인한다.

[단위 테스트](../tests/xlsx/classic-functions.test.mjs)는 원본 값 변경, 잘못된 인수, 덮어쓰기 보호, 저장 및 재열기를 확인한다. [화면 테스트](../verification/xlsx/integer-functions.spec.mjs)는 키보드 탐색, 좁은 화면, 레거시 함수 이름과 계산 결과·오류·표시 형식 저장을 확인한다. 다른 Excel 빌드와 Windows 설치판은 미확인이다.
