# XLSX-821~830 셀 입력과 범위 편집

## 사용 방법

1. 셀을 선택하거나 Shift와 방향키로 직사각형 범위를 잡는다. **Ctrl+Enter**를 누르면 셀 범위 편집창이 열린다. 시트 이름과 범위 주소를 확인한다.
2. 같은 값을 넣으려면 입력값을 적는다. 여러 줄을 입력할 때는 편집창에서 Enter를 누른다. 셀이나 수식줄에서 일반 텍스트를 입력하다가 **Alt+Enter**를 누르면 해당 위치에 줄바꿈을 넣은 편집창이 열린다.
3. 지울 때는 작업 목록에서 행 전체 내용, 열 전체 내용, 셀 서식, 메모, 링크 중 하나를 고른다. 예를 들어 B2:C3에서 행 전체를 선택하면 2~3행의 모든 열이 대상이다. 열 전체는 B~C열의 모든 행이 대상이다. 숨겨진 셀도 포함한다.
4. 대상 표시를 확인한 뒤 적용 또는 지우기를 누른다. Ctrl+Enter로도 확정할 수 있다. Esc는 취소한다. 메모·링크를 지우면 편집기를 다시 열면서 실행 취소 기록이 초기화된다.

| ID | 항목 | 지원 동작 |
| --- | --- | --- |
| XLSX-821 | [셀 내 줄바꿈](https://support.microsoft.com/en-au/excel/start-a-new-line-of-text-inside-a-cell-in-excel) | 셀 입력 중 Alt+Enter로 커서 위치에서 줄을 나누고 텍스트 줄 바꿈 서식을 적용한다. |
| XLSX-822 | [셀 입력 중 방향키](https://support.microsoft.com/en-us/excel/edit-cell-contents) | 일반 텍스트를 편집할 때 좌우 방향키로 커서를 이동한다. 여러 줄 편집창에서는 위아래 이동도 지원한다. |
| XLSX-823 | [다중 셀 동일값 입력](https://support.microsoft.com/en-au/excel/enter-data-manually-in-worksheet-cells) | 한 값으로 여러 셀을 채운 뒤 참조 수식을 다시 계산한다. |
| XLSX-824 | [연속 범위 편집](https://support.microsoft.com/en-us/excel/get-started/select-cell-contents-in-excel) | 한 시트에서 연속 범위의 양 끝을 정규화하고 범위 전체를 한 번에 적용한다. |
| XLSX-825 | [불연속 범위 편집 정책](https://support.microsoft.com/en-us/excel/get-started/select-cell-contents-in-excel) | 불연속 주소를 거부하고 적용 전에 안내한다. 범위를 하나씩 편집한다. |
| XLSX-826 | [행 전체 내용 삭제](https://support.microsoft.com/en-us/excel/clear-cells-of-contents-or-formats) | 선택한 행의 값과 수식을 지우고 행 위치와 서식, 다른 행을 보존한다. |
| XLSX-827 | [열 전체 내용 삭제](https://support.microsoft.com/en-us/excel/clear-cells-of-contents-or-formats) | 선택한 열의 값과 수식을 지우고 열 위치와 서식, 다른 열을 보존한다. |
| XLSX-828 | [선택 셀 서식 지우기](https://support.microsoft.com/en-us/excel/clear-cells-of-contents-or-formats) | 셀 값과 수식을 유지하고 표시 형식과 엔진이 지원하는 글꼴, 정렬, 채우기, 테두리 서식을 지운다. |
| XLSX-829 | [선택 셀 메모 지우기](https://support.microsoft.com/en-us/excel/insert-comments-and-notes-in-excel) | 선택한 셀의 기존 메모와 연결된 VML 메모 도형만 지운다. |
| XLSX-830 | [선택 셀 링크 지우기](https://support.microsoft.com/en-us/excel/work-with-links-in-excel) | 표시 텍스트를 유지하고 선택한 링크와 더 이상 사용하지 않는 링크 관계를 지운다. |

## 데이터 보호와 제한

- B2:C3과 C3:B2는 같은 영역이다. B2,C3과 같은 불연속 주소, 시트 밖 주소, 보호된 시트, 편집창을 연 뒤 버전이 바뀐 문서는 변경하지 않는다.
- [입력 처리](../src/adapters/office/xlsxRangeEdit.js)는 한 번에 4,096셀까지 입력하거나 서식을 지운다. 여러 셀에 같은 수식을 채우는 기능은 제외했다. 수식처럼 보이는 문자를 입력하려면 앞에 작은따옴표를 붙인다. 각 셀의 기존 숫자 형식에 따라 표시가 달라질 수 있다.
- [행·열과 메모 처리](../src/adapters/office/xlsxRangeParts.js)는 행이나 열의 실제 값과 수식이 있는 셀만 찾아 한 번에 4,096개까지 지운다. 행과 열 자체를 삭제하거나 참조 주소를 이동하지 않는다. 조건부 서식이나 표 스타일은 별도로 유지된다.
- 기존 메모는 해당 셀의 메모 내용과 VML 도형을 함께 지운다. 스레드 댓글이 있는 시트, 메모 도형의 좌표가 일치하지 않는 문서는 메모 편집을 거부한다. 링크 지우기는 셀 링크에 적용된다. HYPERLINK 수식과 공유 중인 링크 관계는 유지한다. 여러 셀에 걸친 링크는 전체를 선택해야 한다.

## 검증

- `node --test tests/xlsx/range-edit.test.mjs`로 선택 영역과 경계, 저장과 재열기, 수식 결과, 메모와 링크 관계 및 거부 조건을 검사한다.
- Windows에서 `verification/office-oracle/capture-xlsx-ranges.ps1`을 실행하면 [합성 문서](../verification/office-oracle/xlsx-range-cases.mjs)를 최초 저장한 파일과 다시 저장한 파일을 한국어 Excel로 읽는다. 16.0.20729에서 각각 18개 셀의 값, 수식, 굵기와 표시 형식, 줄 바꿈, 메모와 링크를 대조했다.
- B2:C3에 모두 12를 넣어 G1의 SUM 결과가 24에서 48로 바뀌었다. 4행과 F열을 지워 G2의 D4+F5 결과가 40에서 0으로 바뀌었다. 두 수식의 참조 주소는 유지됐다. D1의 서식과 메모, 링크는 제거하고 표시 텍스트와 옆 셀 E1의 메모 및 링크를 보존했다.
- [화면 검사](../verification/xlsx/range-edit.spec.mjs)는 웹과 데스크톱 빌드에서 방향키, Alt+Enter, Ctrl+Enter, 불연속 범위 차단, 360px 폭과 재열기를 확인한다.
