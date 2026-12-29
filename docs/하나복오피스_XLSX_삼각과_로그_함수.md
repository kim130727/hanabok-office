# XLSX-421~430 삼각·로그 함수

셀을 선택하고 **수식 → 수학 함수 → 삼각·로그**를 연다. 방향키로 함수를 선택하거나 버튼을 누른다. 숫자 또는 같은 시트의 단일 셀을 입력한 뒤 미리보기를 확인하고 **수식 넣기**를 누른다. 기존 내용이 있으면 덮어쓰기 확인이 필요하다.

각도는 라디안 단위다. ATAN2는 **x 좌표를 먼저** 입력한다. 예를 들어 A2가 3, A3이 4라면 `ATAN2(A2,A3)`은 약 0.927295218라디안이다. 두 좌표가 모두 0이면 `#DIV/0!`을 반환한다.

|기능|Microsoft Excel 설명|예제|결과 또는 근삿값|검사 건수|
|---|---|---|---|---:|
|XLSX-421|[LOG10](https://support.microsoft.com/en-us/excel/functions/log10-function)|`LOG10(1000)`|3|11|
|XLSX-422|[ACOS](https://support.microsoft.com/en-us/excel/functions/acos-function)|`ACOS(0.5)`|1.047198|11|
|XLSX-423|[ASIN](https://support.microsoft.com/en-us/excel/functions/asin-function)|`ASIN(-0.5)`|-0.523599|11|
|XLSX-424|[ATAN](https://support.microsoft.com/en-us/excel/functions/atan-function)|`ATAN(1)`|0.785398|12|
|XLSX-425|[ATAN2](https://support.microsoft.com/en-us/excel/functions/atan2-function)|`ATAN2(3,4)`|0.927295|15|
|XLSX-426|[COT](https://support.microsoft.com/en-us/excel/functions/cot-function)|`COT(1)`|0.642093|14|
|XLSX-427|[ACOT](https://support.microsoft.com/en-us/excel/functions/acot-function)|`ACOT(-1)`|2.356194|13|
|XLSX-428|[SEC](https://support.microsoft.com/en-us/excel/functions/sec-function)|`SEC(1)`|1.850816|14|
|XLSX-429|[CSC](https://support.microsoft.com/en-us/excel/functions/csc-function)|`CSC(1)`|1.188395|14|
|XLSX-430|[COTH](https://support.microsoft.com/en-us/excel/functions/coth-function)|`COTH(1)`|1.313035|15|

## Excel과 비교한 결과

Excel 16.0 빌드 20729에서 합성 문서의 원식과 갤러리 수식을 각각 재계산했다. WASM에서 저장하고 다시 연 갤러리의 결과를 비교할 때 오류 코드는 정확히 일치해야 하며, 숫자는 상대 오차 1e-12 이하를 기준으로 삼았다. 기준값이 0이면 정확히 0이어야 한다.

- 130건 중 숫자 88건과 오류 36건이 기준에 맞았다. LOG10의 0과 음수, ACOS와 ASIN의 양쪽 경계, ATAN2의 네 사분면과 축, 0으로 나누기, 참조된 오류와 숫자가 아닌 인수를 포함한다.
- COTH(134217728)과 COTH(-134217728)의 경우 Excel은 각각 1과 −1, WASM 원식은 #NUM!을 반환했다. 갤러리는 절댓값이 2²⁷ 이상이면 SIGN으로 계산하며 참조가 바뀌면 조건을 다시 평가한다. 기존 문서와 수식 입력줄의 원식은 바꾸지 않는다.
- 아래 6건은 WASM과 Excel의 근삿값이 비교 기준보다 더 많이 달랐다. 특이점 부근이나 큰 각도에서 생기는 차이다. 갤러리에서 해당 함수의 주의 사항을 표시한다. [측정 데이터](../verification/office-oracle/xlsx-trig-baseline.json)에 두 값을 따로 남겨서 어느 쪽이 바뀌어도 검사에서 드러나게 했다.

|함수|비교 기준을 벗어난 인수|
|---|---|
|COT|3.14159265358979, 1.5707963267949, 134217727|
|SEC|1.5707963267949, 134217727|
|CSC|3.14159265358979|

## 재검증

- [단위 검사](../tests/xlsx/trig-functions.test.mjs)에서 참조 변경 후 재계산, 저장 수식과 캐시, 오류, 재열기를 확인한다.
- Excel이 설치된 Windows에서 프로젝트 루트의 `./verification/office-oracle/capture-xlsx-gallery.ps1 -Group trig`을 실행한다. 별도 Excel 세션으로 합성 파일만 읽고 결과를 `node_modules/.cache`에 기록한다. 기준 파일은 바꾸지 않는다.
- [화면 검사](../verification/xlsx/integer-functions.spec.mjs)는 웹과 데스크톱 미리보기의 키보드 선택, 좁은 폭, 인수 오류, 숫자 서식, 저장과 재열기를 확인한다. Windows 설치판과 다른 Excel 버전은 확인하지 않았다.
