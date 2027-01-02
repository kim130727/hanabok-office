# XLSX-751~760 레거시 분포 함수 호환 2

수식 탭에서 **함수 모음 → 레거시 분포 2**를 선택한다. 함수명은 Microsoft의 각 함수 설명으로 연결된다. 대화상자에서 대응하는 현대 함수와 인수 입력 순서를 확인할 수 있다.

| 기능 | 레거시 함수 | 대응 함수 | 입력 순서 | 사례 수 |
| --- | --- | --- | --- | ---: |
| XLSX-751 | [FDIST](https://support.microsoft.com/en-us/excel/functions/fdist-function) | F.DIST.RT | 값, 분자 자유도, 분모 자유도 | 266 |
| XLSX-752 | [FINV](https://support.microsoft.com/en-us/excel/functions/finv-function) | F.INV.RT | 오른쪽 꼬리 확률, 분자 자유도, 분모 자유도 | 251 |
| XLSX-753 | [FTEST](https://support.microsoft.com/en-us/excel/functions/ftest-function) | F.TEST | 첫째 표본 범위, 둘째 표본 범위 | 269 |
| XLSX-754 | [GAMMADIST](https://support.microsoft.com/en-us/excel/functions/gammadist-function) | GAMMA.DIST | 값, 형상 α, 척도 β, 누적 | 457 |
| XLSX-755 | [GAMMAINV](https://support.microsoft.com/en-us/excel/functions/gammainv-function) | GAMMA.INV | 확률, 형상 α, 척도 β | 250 |
| XLSX-756 | [HYPGEOMDIST](https://support.microsoft.com/en-us/excel/functions/hypgeomdist-function) | HYPGEOM.DIST | 표본 성공 수, 표본 크기, 모집단 성공 수, 모집단 크기 | 225 |
| XLSX-757 | [LOGINV](https://support.microsoft.com/en-us/excel/functions/loginv-function) | LOGNORM.INV | 확률, 로그 평균, 로그 표준편차 | 167 |
| XLSX-758 | [LOGNORMDIST](https://support.microsoft.com/en-us/excel/functions/lognormdist-function) | LOGNORM.DIST | 값, 로그 평균, 로그 표준편차 | 161 |
| XLSX-759 | [NEGBINOMDIST](https://support.microsoft.com/en-us/excel/functions/negbinomdist-function) | NEGBINOM.DIST | 실패 횟수, 목표 성공 횟수, 성공 확률 | 206 |
| XLSX-760 | [NORMDIST](https://support.microsoft.com/en-us/excel/functions/normdist-function) | NORM.DIST | 값, 평균, 표준편차, 누적 | 338 |

## 입력 예시

- `FDIST(1,5,5)`는 F분포의 오른쪽 꼬리 확률 0.5를 구한다. `FINV(50%,5,5)`는 같은 확률에 해당하는 F값 1을 구한다.
- `FTEST(A2:A4,B2:B4)`는 두 표본의 분산을 비교하는 양측 검정의 p값을 구한다. 표본에 숫자가 부족하거나 분산이 0이면 `#DIV/0!`가 된다.
- `GAMMADIST(2,3,1,TRUE)`는 누적확률을 구하며 FALSE로 바꾸면 확률밀도를 구한다. `GAMMAINV(50%,1,2)`는 형상이 1이고 척도가 2인 감마분포의 중앙값 약 1.38629를 반환한다.
- `HYPGEOMDIST(1,4,5,10)`은 10개 중 성공 항목이 5개일 때 4개를 복원 없이 뽑아 정확히 1개가 성공할 확률 약 0.238095를 구한다.
- `LOGINV(50%,0,1)`은 1을, `LOGNORMDIST(1,0,1)`은 0.5를 반환한다. 두 함수에는 자연로그를 취한 값의 평균과 표준편차를 사용한다.
- `NEGBINOMDIST(2,3,50%)`는 성공 확률이 50%일 때 세 번째 성공까지 실패가 두 번 발생할 확률 0.1875를 구한다.
- `NORMDIST(0,0,1,TRUE)`는 표준정규분포에서 0까지의 누적확률 0.5를 반환한다. FALSE이면 확률밀도 약 0.398942를 반환한다.

## 계산과 저장

[합성 통합 문서](../verification/office-oracle/xlsx-compat-cases.mjs)에서 F열은 원식, G열은 갤러리 수식, H열은 현대 함수다. HYPGEOMDIST와 NEGBINOMDIST는 특정 횟수의 확률을 구하므로 현대 함수에 FALSE를 추가한다. LOGNORMDIST에는 누적확률에 해당하는 TRUE를 추가한다.

한국어 Excel 16.0.20729와 고정 버전 WASM의 원식 결과가 달랐던 192건에 대해 갤러리에서 다음 처리를 적용했다. 기존 문서의 수식은 일괄 변경하지 않는다.

| 함수 | 차이 | 갤러리에서 처리한 조건 |
| --- | ---: | --- |
| FTEST | 45 | 단일 셀의 빈 값과 오류를 왼쪽 인수부터 검사한다. |
| GAMMADIST | 9 | 값 0, 형상 1, 양수 척도에서 확률밀도를 구하면 기준 Excel과 같이 `#NUM!`을 반환한다. |
| HYPGEOMDIST | 114 | 유효한 모집단에서 나올 수 없는 성공 횟수의 확률은 0이다. 표본 크기 또는 모집단 성공 수가 0이면 성공 횟수 0의 확률은 1이다. |
| NEGBINOMDIST | 24 | 성공 확률이 0 또는 1이면 `#NUM!`을 반환한다. |

## 검증과 제한

- `verification/office-oracle/capture-xlsx-gallery.ps1 -Group compat`로 세 열을 Excel에서 재계산하고 [기준값](../verification/office-oracle/xlsx-compat-baseline.json)과 비교했다. 갤러리 수식은 WASM 저장 전후와 Excel에서 2,590건이 모두 일치했다. 숫자는 상대 허용 오차 1e-12로 비교하고 오류 코드는 정확하게 대조했다.
- [단위 테스트](../tests/xlsx/compat-functions.test.mjs)는 원본 셀 변경, 경계값, 오류 전파, 덮어쓰기 보호와 재열기를 확인한다. [화면 테스트](../verification/xlsx/integer-functions.spec.mjs)는 키보드 탐색, 좁은 화면, 레거시 함수 이름과 결과·서식 저장을 확인한다.
- 다른 Excel 빌드와 Windows 설치판은 미확인이다.
