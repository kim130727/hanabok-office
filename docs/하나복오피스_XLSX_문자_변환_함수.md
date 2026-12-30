# XLSX-451~460 문자 변환 함수

결과를 넣을 셀에서 **수식 → 함수 모음 → 문자 변환**을 연다. 인수에는 같은 시트의 셀 주소나 숫자, 큰따옴표로 묶은 문자열을 입력한다. 예를 들어 `"a,b""c"`는 쉼표와 큰따옴표를 포함한 문자열 하나다. 입력 전에 실제로 저장할 수식을 확인할 수 있다.

|기능|Microsoft Excel 참조|인수 예|결과|
|---|---|---|---|
|XLSX-451|[CHAR](https://support.microsoft.com/en-us/excel/functions/char-function)|`45217`|가|
|XLSX-452|[CODE](https://support.microsoft.com/en-us/excel/functions/code-function)|`"한글"`|51153|
|XLSX-453|[UNICHAR](https://support.microsoft.com/en-us/excel/functions/unichar-function)|`128512`|😀|
|XLSX-454|[UNICODE](https://support.microsoft.com/en-us/excel/functions/unicode-function)|`"😀a"`|128512|
|XLSX-455|[T](https://support.microsoft.com/en-us/excel/functions/t-function)|`"가,나"`|가,나|
|XLSX-456|[NUMBERVALUE](https://support.microsoft.com/en-us/excel/functions/numbervalue-function)|`"1.234,56", ",", "."`|1234.56|
|XLSX-457|[DOLLAR](https://support.microsoft.com/en-us/excel/functions/dollar-function)|`1234.56`|₩1,235|
|XLSX-458|[FIXED](https://support.microsoft.com/en-us/excel/functions/fixed-function)|`1234.567, 2, FALSE`|1,234.57|
|XLSX-459|[BAHTTEXT](https://support.microsoft.com/en-us/excel/functions/bahttext-function)|`1`|หนึ่งบาทถ้วน|
|XLSX-460|[PHONETIC](https://support.microsoft.com/en-us/excel/functions/phonetic-function)|`C2`|東京에 등록된 발음 トウキョウ|

## 입력과 호환 범위

- CHAR와 CODE의 문자 코드 기준은 한국어 Windows용 Excel이다. 예를 들어 `CODE("가")`는 45217, `UNICODE("가")`는 44032다. 한글 코드 상수와 직접 입력한 문자열에는 브라우저의 한국어 디코더를 이용한 보정 수식을 제공한다. 비ASCII 문자에 대한 셀 참조와 일부 확장 문자는 실행 환경의 코드페이지에 따라 다를 수 있다. 유니코드 번호를 다룰 때는 UNICHAR와 UNICODE를 사용한다.
- UNICODE는 첫 번째 유니코드 코드 포인트를 읽는다. UNICHAR는 0과 범위 밖 숫자에 #VALUE!, 서로게이트와 비문자 코드에 #N/A를 반환한다.
- NUMBERVALUE는 소수점과 그룹 구분자를 지정할 수 있다. 빈 문자열은 0으로 계산한다. 구분자가 같거나 소수점 뒤에 그룹 구분자가 있으면 #VALUE!를 반환한다.
- DOLLAR는 한국어 Excel의 원화 표기와 기본 소수 자릿수 0을 따른다. FIXED는 자릿수와 쉼표 생략 여부를 받는다. BAHTTEXT는 태국어 금액을 반환한다.
- PHONETIC은 같은 시트의 셀 또는 범위를 받는다. 원본의 발음 정보(rPh)가 있으면 공유 문자열과 인라인 문자열을 읽고 원문에 발음이 붙는 엔진 동작을 보정한다. 이 경우 원문과 발음이 수식에 포함될 수 있다. 참조 값이 달라지면 현재 값에 PHONETIC을 적용한다. 발음 정보가 있는 시트에서 갤러리 입력은 128셀까지 지원한다. 자동 발음 생성은 지원하지 않는다.

## 검증 범위

한국어 Excel 16.0 빌드 20729에서 [기준 데이터](../verification/office-oracle/xlsx-text-baseline.json)의 원식과 갤러리 수식 164쌍을 각각 재계산했다. 문자열과 오류 코드의 일치 여부 및 숫자의 상대 오차 1e-12 이내를 검사했다. 별도의 공유 문자열 예제는 원문 東京과 발음 トウキョウ를 구분해 확인했다.

- 같은 환경의 Windows에서 프로젝트 루트의 `./verification/office-oracle/capture-xlsx-gallery.ps1 -Group text`를 실행하면 합성 파일을 독립 Excel 세션에서 재계산한다. 결과는 `node_modules/.cache`에 기록한다.
- [단위 검사](../tests/xlsx/text-functions.test.mjs)에서 인수 경계와 참조 변경, 발음 정보 보존 및 저장 후 재열기를 확인한다. [화면 검사](../verification/xlsx/integer-functions.spec.mjs)에서는 웹과 데스크톱 미리보기의 키보드 이동, 360px 너비, 한글 문자 코드와 소수 구분자 입력을 확인한다.
- 보정은 갤러리에서 생성한 수식에 적용한다. 기존 문서의 수식은 변경하지 않는다. 다른 Excel 버전·지역 설정과 Windows 설치판은 미검증이다.
