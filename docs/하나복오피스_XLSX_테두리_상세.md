# XLSX 테두리 상세와 텍스트 방향

셀이나 직사각형 범위를 선택하고 **홈 → 테두리 → 테두리 상세**를 연다. 명령 검색에서도 ‘테두리 상세’를 찾을 수 있다. 창 상단에서 시트 이름과 범위를 먼저 확인한다. 미리보기는 범위 왼쪽 위 셀의 서식을 기준으로 한다.

## 선과 글자 배치 바꾸기

1. **이중**, **굵게**, **가늘게**, **점선** 중 하나를 고르고 자동 색, RGB 또는 문서 테마 색을 선택한다.
2. 왼쪽·오른쪽·위쪽·아래쪽 또는 대각선 방향을 누른다. 면마다 선과 색을 바꿀 수 있다. **네 면**은 선택한 각 셀의 네 면에 적용한다. 범위 안의 셀 사이에도 선이 생긴다.
3. **지우개**를 켜고 없앨 위치를 누른다. **선 없음**은 네 면과 양쪽 대각선을 모두 지운다. 하향과 상향 대각선은 따로 켜고 끌 수 있지만 선 종류와 색은 공유한다.
4. **회전 각도**에 -90~90 사이의 정수를 입력한다. 음수는 시계 방향이고 0은 가로 쓰기다. **세로 쓰기**는 문자를 한 글자씩 아래로 쌓는다. **세로 정렬**에서 위쪽·가운데·아래쪽 위치를 따로 지정할 수 있다.
5. **적용**을 누르면 지정한 항목만 바뀌고 편집기가 다시 열린다. 이때 실행 취소 기록이 초기화된다. **선택 초기화**는 창에서 고른 변경을 지우고, Esc와 **취소**는 저장하지 않고 창을 닫는다.

## 저장과 재열기

기존 스타일 표가 있는 편집 가능한 워크시트에서 한 번에 최대 4,096셀을 처리한다. 공유 서식을 직접 바꾸지 않고 같은 테두리와 셀 서식 레코드를 재사용한다. 빈 셀에는 필요한 행과 셀을 추가한다. 기존 글꼴·채우기·숫자 표시 형식, 다른 면과 줄 바꿈은 유지한다.

| 기능 | 검증한 내용 |
| --- | --- |
| XLSX-951 이중 테두리 | 왼쪽 이중선과 별도 시트의 공유 서식 유지 |
| XLSX-952 굵은 테두리 | 위쪽 굵은 실선, 해당 면만 삭제 |
| XLSX-953 가는 테두리 | 오른쪽 가는 실선, 빈 셀의 동일 스타일 재사용 |
| XLSX-954 점선 테두리 | 아래쪽 점선과 자동 색 |
| XLSX-955 하향 대각선 | 두 방향 중 하향만 지울 때 상향선 보존 |
| XLSX-956 상향 대각선 | 방향이 다른 셀을 함께 편집할 때 각 셀의 나머지 방향 유지 |
| XLSX-957 RGB 선 색 | #125640을 불투명 ARGB FF125640으로 저장 |
| XLSX-958 테마 선 색 | 강조 1·2의 테마 인덱스와 테마 파일 유지 |
| XLSX-959 대각선 텍스트 회전 | -45도를 135로 저장한 뒤 Excel에서 -45도로 확인 |
| XLSX-960 세로 텍스트 정렬 | 세로 쓰기 값 255와 세로 위치를 따로 변경 |

2027-01-01 Windows에서 BetterOffice XLSX 0.6.1과 Excel 16.0.20729로 두 파일을 비교했다. Data 시트의 A1에는 네 면과 하향선, -45도 회전과 가운데 정렬을 지정했다. C1에는 상향선과 세로 쓰기, 위쪽 정렬을 적용했다. B1과 Archive 시트 A1의 원래 방향이 유지됐다. WASM에서 입력값 10을 15로 바꾸고 다시 저장하자 Data 시트 C2의 합계가 30에서 35가 됐다.

- `node --test tests/xlsx/borders.test.mjs`로 설정과 삭제, 공유 셀 분리, 새 셀 생성, 입력 경계를 검사한다.
- `verification/office-oracle/capture-xlsx-borders.ps1`은 테스트 파일만 별도 Excel 인스턴스에서 읽기 전용으로 열어 셀 다섯 개씩 대조한다.
- [웹](../verification/ribbon-snapshots/demo/xlsx-borders.png) · [웹 360px](../verification/ribbon-snapshots/demo/xlsx-borders-narrow.png) · [데스크톱](../verification/ribbon-snapshots/desktop/xlsx-borders.png) · [데스크톱 360px](../verification/ribbon-snapshots/desktop/xlsx-borders-narrow.png)

미리보기는 예시 문자열과 대표 선 모양을 사용한다. 편집 화면과 Excel의 세부 표현은 다를 수 있다. 다른 Excel 버전과 Windows 설치판은 별도 확인이 필요하다.

저장 형식은 Microsoft의 [테두리](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.spreadsheet.border?view=openxml-3.0.1)와 [정렬](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.spreadsheet.alignment?view=openxml-3.0.1) 설명을 참조한다.
