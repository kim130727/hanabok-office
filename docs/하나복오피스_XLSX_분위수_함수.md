# XLSX-541~550 분위수 함수

결과 셀을 선택하고 **수식 → 함수 모음 → 분위수**를 연다. 함수를 선택한 뒤 인수만 입력한다. 수식과 결과 범위를 확인하고 **수식 넣기**를 누른다.

## 예제 데이터

| 행 | A | B | C |
| --- | --- | --- | --- |
| 2 | 3 | 1 | 3 |
| 3 | 4 | 2 | x |
| 4 | 5 | 3 | TRUE |

C3은 텍스트, C4는 논리값이다. 아래 함수 이름은 Microsoft 설명으로 연결된다.

| 기능 | 함수 | 입력 인수 | 결과 |
| --- | --- | --- | --- |
| XLSX-541 | [PERCENTILE.EXC](https://support.microsoft.com/en-us/excel/functions/percentile-exc-function) | `A2:B4, 25%` | 1.75 |
| XLSX-542 | [PERCENTRANK.INC](https://support.microsoft.com/en-us/excel/functions/percentrank-inc-function) | `A2:B4, 3, 3` | 0.4 |
| XLSX-543 | [PERCENTRANK.EXC](https://support.microsoft.com/en-us/excel/functions/percentrank-exc-function) | `A2:B4, 3, 3` | 0.428 |
| XLSX-544 | [QUARTILE.INC](https://support.microsoft.com/en-us/excel/functions/quartile-inc-function) | `A2:B4, 1` | 2.25 |
| XLSX-545 | [QUARTILE.EXC](https://support.microsoft.com/en-us/excel/functions/quartile-exc-function) | `A2:B4, 1` | 1.75 |
| XLSX-546 | [RANK.AVG](https://support.microsoft.com/en-us/excel/functions/rank-avg-function) | `3, A2:B4, 0` | 3.5 |
| XLSX-547 | [MODE.MULT](https://support.microsoft.com/en-us/excel/functions/mode-mult-function) | `A2:B4, 4, 5` | 3, 4, 5를 한 열에 표시 |
| XLSX-548 | [STDEVA](https://support.microsoft.com/en-us/excel/functions/stdeva-function) | `C2:C4` | 약 1.527525 |
| XLSX-549 | [STDEVPA](https://support.microsoft.com/en-us/excel/functions/stdevpa-function) | `C2:C4` | 약 1.247219 |
| XLSX-550 | [VARA](https://support.microsoft.com/en-us/excel/functions/vara-function) | `C2:C4` | 약 2.333333 |

## 포함 방식과 동점

- A2:B4의 숫자를 정렬하면 1, 2, 3, 3, 4, 5다. 25% 위치는 양 끝을 포함하는 방식에서 2.25번째, 양 끝을 제외하는 방식에서 1.75번째다. 양옆 값 사이를 보간해 각각 2.25와 1.75를 얻는다.
- PERCENTILE.EXC는 소수나 백분율, 단일 셀로 비율을 받는다. 데이터 수에 비해 양 끝에 너무 가까워 보간할 수 없으면 #NUM!이다. QUARTILE.INC는 0부터 4, QUARTILE.EXC는 1부터 3까지의 번호를 사용한다.
- PERCENTRANK.INC와 PERCENTRANK.EXC는 범위, 찾을 값, 선택 자릿수 순서로 입력한다. 자릿수를 생략하면 3을 사용한다. 숫자가 없거나 찾는 값이 범위 밖이면 #N/A다. 숫자가 하나이고 찾는 값과 같으면 두 함수 모두 한국어 Excel 16.0.20729에서 확인한 1을 반환한다.
- RANK.AVG는 값, 범위, 정렬 방향 순서로 입력한다. 0이나 생략은 내림차순이고 1은 오름차순이다. 예제의 두 3은 3위와 4위에 걸쳐 있으므로 평균 순위 3.5를 반환한다.
- STDEVA와 VARA는 표본, STDEVPA는 모집단을 대상으로 한다. 참조 범위에서 TRUE는 1, FALSE와 텍스트는 0으로 계산하며 빈 셀은 제외한다. C2:C4의 계산 대상은 3, 0, 1이다.

## 공동 최빈값

D2에서 MODE.MULT에 `A2:B4, 4, 5`를 입력하면 3, 4, 5가 각각 두 번 등장한다. D2:D4에 처음 등장한 순서로 값을 기록한다. 반복된 숫자가 없으면 #N/A가 표시된다. 결과의 첫 셀은 확인 후 교체할 수 있고 나머지 칸에 기존 내용이 있으면 전체 입력을 중단한다.

- 현재 시트의 숫자와 범위를 최대 255개 받는다. 참조 셀과 직접 입력한 숫자를 합쳐 최대 1,024개, 결과는 최대 256행이다. 다른 통합 문서 참조와 중첩 수식은 지원하지 않는다.
- 입력 시 최빈값 개수를 확인한 뒤 각 행에 INDEX로 조회하는 수식을 한 번에 기록한다. **출력 범위는 입력 시 고정된다.** 원본이 바뀌면 값은 다시 계산되지만 공동 최빈값이 줄면 남은 칸에 #REF!가 표시될 수 있다. 늘면 기존 범위까지만 표시된다. 개수가 바뀌면 새 빈 범위에 다시 입력한다.

## 검증

[Excel 기준값 543건](../verification/office-oracle/xlsx-quantile-baseline.json)은 빈 범위, 숫자 한 개, 중복과 보간, 오류, 숫자 모양의 텍스트, 논리값과 공동 최빈값의 각 결과 행을 포함한다. [Excel 비교 스크립트](../verification/office-oracle/capture-xlsx-gallery.ps1)를 `-Group quantile`로 실행해 원식과 함수 모음 수식을 별도로 비교한다.

[자동 테스트](../tests/xlsx/quantile-functions.test.mjs)는 Rust·WASM 저장 전후의 수식과 결과, 입력 변경 후 재계산과 출력 영역 보호를 검사한다. 오류 문자열은 정확히 일치해야 하며 수치의 허용 오차는 기준값 절댓값의 10⁻¹²이다. [화면 검사](../verification/xlsx/integer-functions.spec.mjs)는 키보드 이동, 360px 폭, 동점 처리와 여러 행의 저장 및 재열기를 확인한다.
