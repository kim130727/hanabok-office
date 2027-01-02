# XLSX 구조화 테이블

기존 Excel 표 안에서 셀을 선택하면 **표** 탭이 나타난다. **표 → 구조 → 표 구조**를 열거나 명령 검색에서 ‘표 구조’를 선택한다. 작업창 상단의 표 이름, 시트, 범위와 데이터 행 수를 확인한 뒤 작업을 고른다.

## 표 범위와 열 관리

| 기능 | 사용법과 결과 |
| --- | --- |
| XLSX-1041 표 자동 확장 행 | 표 바로 아래의 빈 행에 데이터를 입력하면 저장할 때 연이어 입력한 행까지 표와 필터 범위를 확장한다. 작업창의 **아래 행 확장**으로 행 수를 직접 지정할 수도 있다. |
| XLSX-1042 표 자동 확장 열 | 오른쪽의 빈 열에 입력하면 저장할 때 한 열을 추가한다. 머리글을 입력하지 않으면 Column4처럼 중복되지 않는 이름을 만든다. **오른쪽 열 확장**은 이미 입력된 머리글도 사용할 수 있다. |
| XLSX-1043 머리글 중복 방지 | 같은 표 안에서 양끝 공백, 영문 대소문자, 유니코드 정규화 차이만 있는 이름을 거부한다. 이름 길이는 1~255자다. |
| XLSX-1044 열 이름 변경 | **대상 열**과 **새 열 이름**을 지정한다. 머리글과 표 정의, 다른 시트를 포함한 구조화 참조를 함께 갱신한다. 머리글 직접 입력은 작업창으로 안내한다. |
| XLSX-1045 열 삭제 | 확인란을 선택하고 **삭제**를 누른다. 해당 열의 데이터가 사라지고 표 안의 오른쪽 열만 왼쪽으로 이동한다. 삭제한 열을 가리키는 구조화 참조는 `#REF!`로 바뀐다. 마지막 열은 삭제할 수 없다. |
| XLSX-1050 표 자체 필터 제거 | 선택한 표의 필터와 단추를 제거한다. 다른 표의 필터는 유지한다. 값 목록 조건에서 제외된 숨김 행은 다시 표시하고 조건에 맞는 숨김 행은 그대로 둔다. |

예를 들어 B2:D5 표에서 C6에 숫자를 넣고 편집본을 저장하면 B2:D6으로 확장된다. 기존 문서에서 바로 아래에 있던 메모나 옆 열의 별도 데이터는 자동 확장 대상에서 제외한다. 작업창으로 확장할 때는 이미 존재하는 값도 표에 포함되므로 변경 범위를 확인한다.

## 총계 행

총계는 표 아래의 빈 행을 사용한다. 기존 총계 행이 있으면 선택한 열의 총계만 바뀐다. 총계 행 자체는 필터 범위와 데이터 집계에서 제외한다.

| 기능 | 열 값이 10, 20, N/A일 때 |
| --- | --- |
| XLSX-1046 COUNT | 숫자만 세어 2를 표시한다. |
| XLSX-1047 AVERAGE | 평균 15를 표시한다. |
| XLSX-1048 MIN/MAX | 같은 열에서 MIN은 10, MAX는 20이 된다. 각 열에 서로 다른 함수를 설정할 수 있다. |
| XLSX-1049 사용자 수식 | 표 이름이 Order9이고 열 이름이 Score이면 `=SUM(Order9[Score])*2`의 결과는 60이다. 현재 시트의 참조, 사칙연산, SUM·SUMPRODUCT·COUNT·COUNTA·MAX·MIN·AVERAGE·ROUND·ABS·IF·IFERROR·SUBTOTAL을 지원한다. |

## 범위와 주의점

- 한 행의 머리글과 데이터 행을 갖춘 기존 표를 지원한다. 변경 후 머리글과 총계를 포함해 최대 4,096셀이다. 시트 보호, 병합, 다른 표와의 충돌이 있으면 중단한다. 작업창에서 적용하면 편집기가 다시 열리며 실행 취소 기록이 초기화된다.
- 총계 행이나 계산 열이 있으면 아래 방향 확장을 제한한다. 정렬 상태나 필터 조건이 있는 표는 범위를 확장하거나 열을 삭제하기 전에 해당 설정을 해제한다. 복잡한 필터 조건으로 숨긴 행은 수동 숨김과 구분하기 어려워 제거를 제한한다.
- 열 이름 변경과 삭제는 구조화 참조 기준이다. 일반 A1 주소, 수식 안의 문자열과 외부 문서의 참조는 자동으로 이동하지 않는다. 이동할 열에 셀 주소 수식이 있으면 삭제를 제한한다.
- [표 범위와 총계 행](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.spreadsheet.table?view=openxml-3.0.1), [표 열과 집계 함수](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.spreadsheet.tablecolumn?view=openxml-3.0.1)를 시트의 셀과 함께 저장한다. 숫자를 세는 COUNT에는 [countNums](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.spreadsheet.totalsrowfunctionvalues?view=openxml-3.0.1)와 SUBTOTAL 102를 사용한다.

## 검증

- `node --test tests/xlsx/structured-table.test.mjs`로 확장, 중복 차단, 참조 변경, 총계 계산, 외부 호출 차단, 다른 표와 수동 숨김 보존을 검사한다.
- `verification/office-oracle/capture-xlsx-structured-table.ps1`은 시험 문서를 생성하고 별도의 Excel에서 읽기 전용으로 연다. 2027-01-02 Windows Excel 16.0.20729에서 최초 저장본과 BetterOffice XLSX 0.6.1로 G4를 편집한 재저장본 각각 10개 표의 범위, 머리글, 열 개수, 합계, 총계 및 필터 상태를 확인했다.
- `verification/xlsx/structured-table.spec.mjs`에서 표 탭 표시, 키보드 조작, 좁은 화면, 이름 충돌, 총계 수식, 저장 후 재열기, 필터 제거와 삭제 취소를 검증한다.
- [웹](../verification/ribbon-snapshots/demo/xlsx-structured-table.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-structured-table-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-structured-table.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-structured-table-narrow.png)
