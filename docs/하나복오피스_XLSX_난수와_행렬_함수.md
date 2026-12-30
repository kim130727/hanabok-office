# XLSX-441~450 난수·행렬 함수

결과를 놓을 첫 셀을 선택하고 **수식 → 함수 모음 → 난수·행렬**을 연다. RAND는 인수가 없다. 나머지 함수는 미리 채워진 예를 수정하고 결과 범위를 확인한 뒤 **수식 넣기**를 누른다. 문자열은 큰따옴표 안에 입력한다.

|기능|Microsoft Excel 참조|입력 예|결과|
|---|---|---|---|
|XLSX-441|[RAND](https://support.microsoft.com/en-us/excel/functions/rand-function)|`RAND()`|0 이상 1 미만|
|XLSX-442|[RANDBETWEEN](https://support.microsoft.com/en-us/excel/functions/randbetween-function)|`RANDBETWEEN(1,6)`|1~6의 정수|
|XLSX-443|[ROMAN](https://support.microsoft.com/en-us/excel/functions/roman-function)|`ROMAN(499,0)`|CDXCIX|
|XLSX-444|[ARABIC](https://support.microsoft.com/en-us/excel/functions/arabic-function)|`ARABIC("XIV")`|14|
|XLSX-445|[BASE](https://support.microsoft.com/en-us/excel/functions/base-function)|`BASE(255,16,4)`|00FF|
|XLSX-446|[DECIMAL](https://support.microsoft.com/en-us/excel/functions/decimal-function)|`DECIMAL("FF",16)`|255|
|XLSX-447|[MDETERM](https://support.microsoft.com/en-us/excel/functions/mdeterm-function)|`MDETERM(A2:B3)`|행렬식|
|XLSX-448|[MINVERSE](https://support.microsoft.com/en-us/excel/functions/minverse-function)|`MINVERSE(A2:B3)`|역행렬|
|XLSX-449|[MMULT](https://support.microsoft.com/en-us/excel/functions/mmult-function)|`MMULT(A2:B3,A2:B3)`|행렬곱|
|XLSX-450|[MUNIT](https://support.microsoft.com/en-us/excel/functions/munit-function)|`MUNIT(3)`|3×3 단위행렬|

## 행렬 결과를 넣는 방법

A2:B3에 첫 행이 3, 1이고 둘째 행이 4, 2인 행렬이 있다고 하자. D2에서 `MMULT(A2:B3,A2:B3)`를 선택하면 결과는 다음과 같다.

|행|D열|E열|
|---|---:|---:|
|2|13|5|
|3|20|8|

BetterOffice 0.6.1에서 배열 수식을 셀 하나에 넣으면 첫 원소만 표시된다. 갤러리는 결과 크기를 먼저 계산하고 전체 범위에 셀별 수식을 한 번에 입력한다. MMULT는 각 행과 열을 지정하고 MINVERSE와 MUNIT는 INDEX로 각 원소를 선택한다. D2의 실제 수식은 `MMULT(A2:B2,A2:A3)`이다. 각 셀은 독립적인 수식으로 남아 원본 값이 바뀌면 다시 계산한다. Excel의 동적 배열처럼 출력 영역이 자동으로 커지거나 줄어들지는 않는다.

- 결과와 입력이 겹치거나 시트 밖으로 나가는 경우 입력을 중단한다. 첫 셀은 덮어쓰기를 확인할 수 있다. 그 외 결과 셀에 값이나 수식이 있으면 첫 셀을 포함한 전체 영역을 변경하지 않는다.
- 같은 시트에서 왼쪽 위부터 오른쪽 아래로 범위를 지정한다. 갤러리의 계산 부담을 줄이기 위해 MDETERM은 최대 52×52, MINVERSE는 16×16까지 지원한다. MMULT의 결과는 행·열 각각 32개까지, 곱하는 행과 열의 길이는 256개까지다. MUNIT는 크기를 정할 수 있도록 1부터 32까지의 정수 상수를 받는다.
- 예제의 소수점 이하는 셀의 기존 숫자 서식에 따라 다르게 표시될 수 있다. 역행렬이 없는 경우 #NUM!이 표시된다.

## 검증 범위

[기준 데이터](../verification/office-oracle/xlsx-matrix-baseline.json)는 78건, 결과 셀 111개다. 난수 6건은 값을 고정하지 않고 재계산마다 범위와 정수 여부를 검사한다. 나머지 항목은 Excel의 문자열, 수치, 오류 코드 및 행렬 원소를 비교한다. 난수의 통계적 분포는 검사하지 않았다.

- Excel이 설치된 Windows의 저장소 루트에서 `./verification/office-oracle/capture-xlsx-matrix.ps1`을 실행한다. 별도 Excel 세션에서 합성 파일만 열고 빈 영역에 배열 원식을 계산한다. 결과는 프로젝트의 `node_modules/.cache`에 남기며 기준 파일은 바꾸지 않는다.
- [단위 검사](../tests/xlsx/matrix-functions.test.mjs)는 재계산과 저장·재열기, 행렬 차원, 겹치는 범위와 기존 내용 보호를 검사한다.
- [화면 검사](../verification/xlsx/integer-functions.spec.mjs)는 웹과 데스크톱 미리보기에서 키보드 선택, 360px 폭, 결과 입력 및 기존 셀 보호를 검사한다. Windows 설치판과 다른 Excel 버전은 미확인이다.
