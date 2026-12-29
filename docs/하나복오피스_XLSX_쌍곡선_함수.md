# XLSX-431~440 쌍곡선 함수와 ATANH 경계

셀을 선택하고 **수식 → 수학 함수 → 쌍곡선**을 연다. 표에서 함수를 선택하고 숫자 하나 또는 같은 시트의 셀 주소 하나를 입력한다. 수식 미리보기를 확인하고 **수식 넣기**를 누른다. 기존 값이 있는 셀은 덮어쓰기 확인이 필요하다.

|기능|Microsoft Excel 참조|입력 예|결과 또는 근삿값|비교 건수|
|---|---|---|---:|---:|
|XLSX-431|[SINH](https://support.microsoft.com/en-us/excel/functions/sinh-function)|`SINH(1)`|1.175201|26|
|XLSX-432|[COSH](https://support.microsoft.com/en-us/excel/functions/cosh-function)|`COSH(1)`|1.543081|26|
|XLSX-433|[TANH](https://support.microsoft.com/en-us/excel/functions/tanh-function)|`TANH(1)`|0.761594|17|
|XLSX-434|[ASINH](https://support.microsoft.com/en-us/excel/functions/asinh-function)|`ASINH(2)`|1.443635|18|
|XLSX-435|[ACOSH](https://support.microsoft.com/en-us/excel/functions/acosh-function)|`ACOSH(2)`|1.316958|21|
|XLSX-436|[ATANH](https://support.microsoft.com/en-us/excel/functions/atanh-function)|`ATANH(0.5)`|0.549306|24|
|XLSX-437|[ACOTH](https://support.microsoft.com/en-us/excel/functions/acoth-function)|`ACOTH(2)`|0.549306|19|
|XLSX-438|[SECH](https://support.microsoft.com/en-us/excel/functions/sech-function)|`SECH(1)`|0.648054|25|
|XLSX-439|[CSCH](https://support.microsoft.com/en-us/excel/functions/csch-function)|`CSCH(1)`|0.850918|25|

## XLSX-440 ATANH 경계 정의역

ATANH의 입력 범위는 −1보다 크고 1보다 작은 수다. 갤러리에서 양 끝값이나 범위 밖 숫자를 넣으면 입력 전에 `#NUM!` 안내가 나타난다. 오류 처리를 포함한 통합 문서를 만들 수 있도록 수식 입력은 허용한다. 참조 셀은 계산 시점의 값을 사용한다.

|입력|결과|
|---|---|
|`ATANH(-1)`, `ATANH(1)`|#NUM!|
|`ATANH(-0.999999999999999)`|약 −17.6163615864504|
|`ATANH(0.999999999999999)`|약 17.6163615864504|
|`ATANH(0)`|0|
|`ATANH(1.00000000000001)`|#NUM!|

## 계산과 저장

Excel 16.0 빌드 20729와 BetterOffice 0.6.1을 비교했다. 원식의 값이 다르게 나오는 입력에는 갤러리에서 보정 수식을 미리 보여 준다. 기존 문서의 수식과 수식 입력줄에 직접 적은 원식은 변경하지 않는다.

- SINH와 COSH는 지수 계산의 한계, ASINH와 ACOSH는 제곱 계산의 한계를 반영한다. ASINH의 0 근처와 ACOSH의 1 근처에서는 로그를 사용한다.
- ATANH는 음수에서 양수의 결과에 음의 부호를 붙여 −1 근처의 오차를 줄인다.
- SECH와 CSCH는 절댓값 2²⁷ 이상에서 이 Excel 빌드가 반환한 0을 따른다. `CSCH(0)`은 `#DIV/0!`이다.
- `SECH(709)`와 `CSCH(-709)` 등의 수식 결과는 절댓값이 약 2.434 × 10⁻³⁰⁸이다. 소수점 뒤에 250자리 이상이 이어지는 0.x 형태의 숫자 수식 캐시는 지수 표기로 저장한다. Excel이 긴 소수 때문에 편집본을 열지 못하는 문제를 방지한다. 수식 외의 셀 값과 텍스트는 유지한다.

## 재검증

[Excel 기준 데이터](../verification/office-oracle/xlsx-hyperbolic-baseline.json) 201건은 ATANH 경계 검사를 포함한다. 숫자 132건은 상대 오차 1e-12 이내로 비교하며 0은 정확히 일치해야 한다. 오류 69건은 코드가 일치해야 한다.

- Windows에서 Excel이 설치된 경우 저장소 루트의 `./verification/office-oracle/capture-xlsx-gallery.ps1 -Group hyperbolic`을 실행한다. 별도 Excel 세션에서 합성 파일의 원식과 갤러리 수식을 재계산하고 WASM 결과와 비교한다.
- [단위 검사](../tests/xlsx/hyperbolic-functions.test.mjs)에서 참조 변경에 따른 재계산, 오류, 저장 캐시와 재열기를 검사한다.
- [화면 검사](../verification/xlsx/integer-functions.spec.mjs)에서 웹과 데스크톱 미리보기의 키보드 이동, 360px 폭, ATANH 안내, 저장과 재열기를 확인한다. 다른 Excel 버전과 Windows 설치판은 미확인이다.
