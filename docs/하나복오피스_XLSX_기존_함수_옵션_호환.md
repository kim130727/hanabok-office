# XLSX-791~800 기존 함수 옵션 호환

기존 수식줄과 셀 편집기에서 `=`로 시작하는 수식을 직접 입력한다. 리본 명령과 함수 모음 항목은 추가하지 않았다. 아래 함수명은 Microsoft의 설명으로 연결된다.

| ID | 함수 | 확인한 동작 | 수식 수 | 결과 셀 수 |
| --- | --- | --- | ---: | ---: |
| XLSX-791 | [UNIQUE](https://support.microsoft.com/en-us/excel/functions/unique-function) | 세 번째 인수가 TRUE이면 한 번만 나타나는 행 또는 열을 원래 순서로 구한다. | 6 | 26 |
| XLSX-792 | [FILTER](https://support.microsoft.com/en-us/excel/functions/filter-function) | 조건에 맞는 행이 없으면 지정한 문자열, 숫자 또는 논리값을 반환한다. | 6 | 16 |
| XLSX-793 | [SORTBY](https://support.microsoft.com/en-us/excel/functions/sortby-function) | 둘 이상의 정렬 기준을 순서대로 적용하고 각 기준의 오름차순과 내림차순을 구별한다. | 4 | 35 |
| XLSX-794 | [XLOOKUP](https://support.microsoft.com/en-us/excel/functions/xlookup-function) | 역방향 검색 모드 -1에서 중복 키의 마지막 값과 찾지 못했을 때의 값을 구별한다. | 9 | 9 |
| XLSX-795 | [XMATCH](https://support.microsoft.com/en-us/excel/functions/xmatch-function) | 일치 모드 2에서 별표, 물음표, 물결표 이스케이프와 역방향 검색을 처리한다. | 34 | 34 |
| XLSX-796 | [MATCH](https://support.microsoft.com/en-us/excel/functions/match-function) | 오름차순 1과 내림차순 -1에서 근사 위치와 범위 밖의 오류를 구별한다. | 30 | 30 |
| XLSX-797 | [VLOOKUP](https://support.microsoft.com/en-us/excel/functions/vlookup-function) | 첫 열이 오름차순인 표에서 TRUE와 인수 생략 시 경계값을 비교한다. | 16 | 16 |
| XLSX-798 | [HLOOKUP](https://support.microsoft.com/en-us/excel/functions/hlookup-function) | 첫 행이 오름차순인 표에서 TRUE와 인수 생략 시 경계값을 비교한다. | 16 | 16 |
| XLSX-799 | [INDEX](https://support.microsoft.com/en-us/excel/functions/index-function) | 같은 시트의 여러 영역에서 지정한 영역 번호의 행과 열 값을 구한다. | 7 | 7 |
| XLSX-800 | [OFFSET](https://support.microsoft.com/en-us/excel/functions/offset-function) | 음수 행과 열 이동, 시트 범위 밖 이동 오류와 중첩 집계를 확인한다. | 7 | 7 |
| 합계 | | | 135 | 196 |

OFFSET에는 SUM과 INDEX 안에서 사용한 두 수식을 포함했다. 나머지 INDEX 수식은 모두 다중 영역 참조형이다.

## 입력 예시

[합성 표본](../verification/office-oracle/xlsx-option-cases.mjs)의 A1:B5에는 순서대로 alpha와 10, beta와 20, alpha와 30, delta와 40, gamma와 50이 있다.

- `=UNIQUE(A1:A5,FALSE,TRUE)`의 결과는 beta, delta, gamma다. 두 번 나타난 alpha는 제외한다.
- `=XLOOKUP("alpha",A1:A5,B1:B5,"없음",0,-1)`은 끝에서부터 조회해 30을 반환한다.
- `=XMATCH("a*?",A1:A5,2)`는 1을 반환한다. 검색 순서를 -1로 설정하면 3이다. 실제 별표는 `~*`로 검색한다.
- `=INDEX((A1:B2,A3:B5),2,2,2)`는 두 번째 영역에서 두 번째 행과 두 번째 열이 만나는 B4의 값 40을 반환한다.
- `=OFFSET(B3,-1,-1)`은 위로 한 행, 왼쪽으로 한 열 이동해 A2의 beta를 반환한다.

## 계산과 저장

1. **배열** — 고정 버전 WASM에서 직접 입력하는 시점에는 첫 셀만 보일 수 있다. UNIQUE, FILTER, SORTBY가 직접 반환하는 배열에 대해 저장할 때 동적 배열 정보와 기준 셀을 기록한다. Excel의 암시적 교차로 결과가 한 셀로 축소되지 않도록 한다. 전체 결과 범위는 다시 열 때 계산한다. 기존 결과 범위와 다른 종류의 메타데이터는 덮어쓰지 않는다.
2. **조회와 참조** — [편집기 어댑터](../src/adapters/office/xlsxFormulaOptions.js)는 역방향 XLOOKUP, 와일드카드 XMATCH, 내림차순 MATCH, 다중 영역 INDEX의 단순 참조에 호환 수식을 사용한다. 편집 중 수식줄에는 원식과 계산식을 포함한 IF가 표시될 수 있다. [저장 처리](../src/adapters/office/xlsxFormulaCaches.js)에서 생성한 수식이 그대로일 때만 원식을 복원한다. 사용자가 계산 분기를 바꾼 수식은 유지한다.
3. **제한** — 조회 보정은 같은 시트의 단일 행 또는 단일 열을 대상으로 하며 와일드카드는 최대 4,096셀이다. 다른 시트의 참조, 임의의 중첩식, 지원 범위를 벗어난 인수는 기존 엔진에 맡긴다. 공유 수식과 다른 유형의 메타데이터에 동적 배열 정보를 강제로 추가하지 않는다. 외부 연결을 갱신하지 않는다.

## 검증 방법과 결과

- 한국어 Excel 16.0.20729에서 최초 저장본과 재저장본을 각각 다시 계산했다. 두 파일 모두 135개 원식과 196개 결과 셀이 일치했다. 입력 타입, 배열의 행·열 수, 빈 결과 대체값, 근사 일치 경계와 오류 코드를 검사했다. 두 저장본에서 Q1의 소수점 두 자리 표시 형식도 유지됐다. 다른 Excel 버전과 Windows 설치판은 미확인이다.
- Windows의 저장소 루트에서 `verification/office-oracle/capture-xlsx-options.ps1`을 실행하면 로컬 합성 파일 두 개를 만들고 [기준값](../verification/office-oracle/xlsx-options-baseline.json)과 대조한다. 기준 파일은 자동으로 덮어쓰지 않는다.
- `node --test tests/xlsx/formula-options.test.mjs`로 WASM 재열기, 원식 복원, 수정한 분기와 기존 메타데이터 보호를 확인한다. [수식줄 테스트](../verification/xlsx/formula-options.spec.mjs)는 웹과 데스크톱 빌드에서 직접 입력, 키보드 확정, 다운로드와 재열기 후 입력 셀 변경을 검사한다.
