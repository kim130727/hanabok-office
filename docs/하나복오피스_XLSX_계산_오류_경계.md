# XLSX-891~900 계산 오류 경계

## 입력과 오류 복구

수식줄에서 `=12/A5`를 입력하면 A5가 0일 때 `#DIV/0!`가 표시된다. 이 결과를 B5에 두면 `=B5+1`도 같은 오류가 나고, `=IFERROR(B5,99)`는 99를 반환한다. A5를 4로 바꾸면 세 셀은 각각 3, 4, 3으로 갱신된다.

- 완전히 빈 셀은 덧셈에서 0으로 계산한다. 수식 `=""`의 결과에 1을 더하면 `#VALUE!`가 된다.
- `=1E+308`처럼 양의 수치 입력 한도 9.99999999999999E+307을 초과하는 숫자는 오류 위치를 표시하고 확정을 보류한다. 계산 결과에는 다른 한계가 적용된다. `=10^308`은 1E+308이고 `=10^309`는 `#NUM!`이다.
- 0의 0제곱은 `#NUM!`, 0의 음수 제곱은 `#DIV/0!`로 처리한다. `=IFERROR(0^0,13)`의 결과는 13이다.
- `="1,200"+3`처럼 큰따옴표 안의 쉼표가 세 자리 그룹을 구분하는 단순 산술식은 1203을 반환한다.

## 저장 및 재열기 검증

첫 저장 시 A1은 비어 있고 A2는 `=""`, A3은 문자로 저장한 12, A4는 TRUE, A5는 0, A8은 309, A13과 A14는 0이다. 다시 열어 같은 순서로 3, 4, 문자 bad, FALSE, 4, 2, 2, 3을 입력했다. D1:D3은 1, 2, 3이고 E1:E3은 4, 5, 6이다.

| 셀 | 수식 | 첫 저장 | 재저장 |
| --- | --- | ---: | ---: |
| B1 | `=A1+5` | 5 | 8 |
| B2 | `=A2+1` | #VALUE! | 5 |
| B3 | `=A3*2` | 24 | #VALUE! |
| B4 | `=A4+2` | 3 | 2 |
| B5 | `=12/A5` | #DIV/0! | 3 |
| B6 | `=IF(A5=0,MissingRate,8)` | #NAME? | 8 |
| B7 | `=IF(A5=0,#REF!,7)` | #REF! | 7 |
| B8 | `=10^A8` | #NUM! | 100 |
| B9 | `=IF(A5=0,SUMPRODUCT(D1:D3,E1:E2),SUMPRODUCT(D1:D3,E1:E3))` | #VALUE! | 32 |
| B10 | `=IF(A5=0,17,B5)` | 17 | 3 |
| B11 | `=IFERROR(B5,99)` | 99 | 3 |
| B12 | `=B5+1` | #DIV/0! | 4 |
| B13 | `=A13^A14` | #NUM! | 8 |
| B14 | `=POWER(A13,-1)` | #DIV/0! | 0.5 |
| B15 | `=IFERROR(0^0,13)` | 13 | 13 |
| B16 | `=IF(FALSE,0^0,42)` | 42 | 42 |
| B17 | `="1,200"+3` | 1203 | 1203 |
| B18 | `=ISBLANK(A1)` | TRUE | FALSE |
| B19 | `=IFERROR(B2,99)` | 99 | 5 |
| B20 | `=10^308` | 1E+308 | 1E+308 |
| B21 | `=SUMPRODUCT(D1:D3,E1:E2)` | #VALUE! | #VALUE! |
| B22 | `=SUM(A3:A4)` | 0 | 0 |
| B23 | `=B13+1` | #NUM! | 9 |
| B24 | `=ISERROR(B13)` | TRUE | FALSE |
| B25 | `=0^A14` | #NUM! | 0 |

- `node --test tests/xlsx/calculation-edges.test.mjs`로 WASM 재계산과 재열기, 셀 유형, 수식 보존 및 동일 문서에서의 오류 재발을 확인한다.
- `verification/office-oracle/capture-xlsx-calculation-edges.ps1`로 두 파일을 한국어 Excel 16.0.20729에서 읽기 전용으로 열어 다시 계산했다. 파일마다 수식 원문과 결과 25건이 일치했다.
- `verification/xlsx/calculation-edges.spec.mjs`에서 웹과 데스크톱 빌드의 수식줄 입력, 좁은 화면 경고, 저장본 및 재저장본의 수식과 계산 캐시를 검사한다.

## 적용 범위

BetterOffice 0.6.1과 Excel의 계산 차이를 보정할 때는 기존 수식 옵션 처리 방식으로 원문과 계산식을 함께 유지한다. 수식줄에 내부 계산식이 보일 수 있다. 수식줄에 초점을 두면 위에 입력 원문이 표시된다. 수정하려면 수식줄 전체를 새 수식으로 바꾼다. 저장할 때 원문으로부터 생성한 식과 일치하는 경우에만 내부 계산식을 제거한다.

보정 대상은 숫자·논리값·문자열·단일 A1 참조를 쓰는 단순 산술식과 `POWER`, 그리고 `IF`·`IFERROR`의 직접 인수다. 일반 셀의 표시 형식이나 다른 지역의 구분 기호는 바꾸지 않는다. 임의로 중첩한 식, 외부 연결, 공유 수식, 동적 배열의 보정은 검증 범위에 포함하지 않았다.

근거 자료로 Microsoft의 [Excel 사양과 제한](https://support.microsoft.com/en-gb/excel/excel-specifications-and-limits), [수식 오류 감지](https://support.microsoft.com/en-us/excel/detect-formula-errors-in-excel), [SUMPRODUCT의 배열 크기 오류](https://support.microsoft.com/en-gb/excel/how-to-correct-a-value-error-in-the-sumproduct-function)를 참고했다.
