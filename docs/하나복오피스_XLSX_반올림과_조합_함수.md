# XLSX-411~420 반올림과 조합 함수

결과를 넣을 셀을 선택한 뒤 **수식 → 수학 함수 → 반올림·조합**을 연다. 함수 버튼에서 방향키로 이동하고 인수 칸에 쉼표로 구분한 값을 적는다. 수식을 확인하고 **수식 넣기**를 누른다. 값이나 수식이 들어 있는 셀은 기존 내용 바꾸기를 확인해야 한다.

|기능|Excel 참조|입력 예|결과|
|---|---|---|---|
|XLSX-411|[CEILING](https://support.microsoft.com/en-us/excel/functions/ceiling-function)|`4.3,2`|6|
|XLSX-412|[FLOOR](https://support.microsoft.com/en-us/excel/functions/floor-function)|`4.3,2`|4|
|XLSX-413|[CEILING.PRECISE](https://support.microsoft.com/en-us/excel/functions/ceiling-precise-function)|`-4.3`|-4|
|XLSX-414|[FLOOR.PRECISE](https://support.microsoft.com/en-us/excel/functions/floor-precise-function)|`-4.3`|-5|
|XLSX-415|[ISO.CEILING](https://support.microsoft.com/en-us/excel/functions/iso-ceiling-function)|`-4.3`|-4|
|XLSX-416|[MULTINOMIAL](https://support.microsoft.com/en-us/excel/functions/multinomial-function)|`2,3,4`|1260|
|XLSX-417|[FACT](https://support.microsoft.com/en-us/excel/functions/fact-function)|`5`|120|
|XLSX-418|[FACTDOUBLE](https://support.microsoft.com/en-us/excel/functions/factdouble-function)|`6`|48|
|XLSX-419|[COMBIN](https://support.microsoft.com/en-us/excel/functions/combin-function)|`5,2`|10|
|XLSX-420|[COMBINA](https://support.microsoft.com/en-us/excel/functions/combina-function)|`5,2`|15|

배수는 CEILING과 FLOOR에서 필수다. PRECISE 두 함수와 ISO.CEILING에서 생략하면 1로 계산한다. MULTINOMIAL은 범위도 받는다. 다른 함수는 개별 셀이나 값을 입력한다. 직접 순환 참조, 잘못된 셀 주소, 15자리를 초과하는 유효 숫자를 거부한다.

## Excel과 계산 결과가 달랐던 예제

|입력|WASM 0.6.1 원식|Excel 재계산|갤러리 처리|
|---|---|---|---|
|FLOOR(0.3,0.1)|0.2|약 0.3|양수 배수에 FLOOR.PRECISE 사용|
|FLOOR(5,0)|0|#DIV/0!|0 배수와 0인 피제수를 구분|
|FACTDOUBLE(-1), FACTDOUBLE(-0.5)|#NUM!|1|해당 음수 구간을 IF로 처리|
|COMBINA(3,4)|#NUM!|15|전체 개수가 양수이고 선택 개수가 더 크면 중복 조합을 COMBIN으로 계산|

갤러리는 보정이 필요한 경우 안내와 함께 실제로 저장할 수식을 보여 준다. 참조 셀은 그대로 두어 값이 바뀌면 다시 계산한다. 기존 수식과 수식 입력줄에 직접 적은 원식은 바꾸지 않아 위 차이가 남을 수 있다.

FACT(170), FACTDOUBLE(300)처럼 결과가 매우 크면 WASM이 수백 자리 십진수로 저장하여 Excel에서 파일이 열리지 않았다. 편집본을 내보낼 때 워크시트의 숫자 수식 결과 중 250자리 이상인 정수 캐시를 지수 표기로 바꾼다. 수식이나 텍스트 값은 유지하며 원본 다운로드는 변경하지 않는다.

## 검증 범위

- [기준 데이터](../verification/office-oracle/xlsx-rounding-baseline.json)에 있는 97건을 테스트한다. 오류는 문자열로 일치해야 하고 숫자는 상대 오차 1e-12 이내로 비교한다. 0은 정확히 일치해야 한다.
- Windows에서 Excel을 사용할 수 있으면 프로젝트 루트에서 `./verification/office-oracle/capture-xlsx-rounding.ps1`을 실행한다. 합성 문서의 F열 원식과 G열 갤러리 수식을 별도 Excel 세션에서 재계산하고 WASM 결과와 비교한다. 결과 파일은 `node_modules/.cache`에 남으며 기준 파일은 자동 교체하지 않는다.
- [단위 검사](../tests/xlsx/rounding-functions.test.mjs)는 저장 캐시, 재열기, 참조 변경과 다른 부품 보존을 확인한다. [화면 검사](../verification/xlsx/integer-functions.spec.mjs)는 웹과 데스크톱 미리보기에서 키보드, 360px 폭, 편집본 저장과 재열기를 확인한다.
- Windows 설치판, 다른 버전의 Excel과 전체 입력 조합은 확인하지 않았다.
