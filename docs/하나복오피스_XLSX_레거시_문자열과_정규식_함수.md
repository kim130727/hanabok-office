# XLSX-471~480 레거시 문자열과 정규식 함수

셀을 선택하고 **수식 → 함수 모음 → 바이트·패턴**에서 함수를 고른다. 예를 들어 LEFTB를 선택해 `"서울역", 4`를 넣으면 서울이 반환된다. REGEXEXTRACT에 `"A12 B34", "[0-9]+", 1`을 입력하면 옆으로 두 칸에 문자열 12와 34를 기록한다.

## 한국어 Excel과 바이트 경계

| ID | 함수 | 동작 |
| --- | --- | --- |
| 471~472 | LEFTB, RIGHTB | 양 끝 중 한쪽에서 주어진 바이트 수만큼 가져온다. 생략하면 1바이트다. |
| 473 | MIDB | 1부터 시작하는 위치와 길이로 부분 문자열을 얻는다. |
| 474 | LENB | 한글과 ASCII가 섞인 문자열의 바이트 수를 센다. |
| 475 | REPLACEB | 바이트 위치와 길이로 지정한 부분을 바꾼다. |
| 476 | SEARCHB | 대소문자를 구분하지 않고 시작 바이트를 찾는다. 상수끼리 검색할 때 와일드카드와 물결표 이스케이프를 사용할 수 있다. |

한국어 Windows Excel에서 측정한 결과를 기준으로 한다. 예를 들어 `A가B`를 왼쪽 2바이트로 자르면 A 뒤에 공백이 붙는다. 한글은 2바이트, ASCII는 1바이트다. 이 값은 UTF-8 파일 크기와 다르다. 갤러리 수식은 LENB로 한국어 계산 환경을 구분해 원식 또는 바이트 경계를 계산하는 LET 수식을 사용한다. 셀 참조는 다시 계산된다. 반각 가나, 확장 문자, 이모지의 일부 경계와 다른 지역 설정은 차이가 날 수 있다. 와일드카드 패턴을 셀 참조로 간접 지정하는 경우는 보장하지 않는다.

## 정규식과 언어 추정

| ID | 함수 | 동작 |
| --- | --- | --- |
| 477 | REGEXTEST | 일치하면 TRUE, 일치하지 않으면 FALSE를 반환한다. |
| 478 | REGEXEXTRACT | 모드 0은 첫 일치, 1은 모든 일치, 2는 첫 일치의 캡처 그룹이다. 찾지 못하면 #N/A를 표시한다. |
| 479 | REGEXREPLACE | 0은 전체, 양수는 앞에서부터, 음수는 뒤에서부터 해당 순번만 바꾼다. 대체 문자열에서 `$1`로 첫 그룹을 쓸 수 있다. |
| 480 | DETECTLANGUAGE | 문자를 외부로 보내지 않는다. 한글은 ko, 가나는 ja, 한자는 zh-Hans, 일부 영어 단어는 en으로 추정한다. 단서가 없으면 #N/A다. |

- 정규식의 마지막 대소문자 옵션은 0이 기본이며 1은 대소문자를 무시한다. 패턴과 치환 문자열은 큰따옴표로 묶는다. 문자열 내부의 큰따옴표는 두 번 쓴다.
- 로컬 계산은 Excel PCRE2와 브라우저 정규식에 공통으로 쓰이는 제한된 문법을 대상으로 한다. 원문과 결과는 각각 255자, 패턴은 128자까지다. 중첩 그룹, 그룹 반복, 패턴 역참조, 전후방 탐색, 가변 반복 3개 이상 등은 거부한다. 유니코드 문자 분류나 치환 방식은 엔진에 따라 다를 수 있다.
- 정규식 지원 Excel에서 원식을 우선하도록 IFERROR를 사용한다. 다른 환경에는 로컬 결과를 제공한다. 여러 결과는 최대 32열에 INDEX로 나눠 넣는다. 범위는 삽입할 때 고정되며 첫 셀 외에 기존 내용이 있으면 쓰기를 중단한다.
- **정규식과 언어 추정에 셀 참조를 쓰면 원문과 결과가 수식에 들어간다.** 지원하지 않는 엔진에서 원문이 바뀌면 EXACT로 비교해 #N/A를 표시한다. 값을 새로 계산하려면 함수를 다시 입력한다. 원문을 수식에 남길 수 없는 문서에는 사용하지 않는다.
- 언어 추정은 외부 서비스 없이 위 순서대로 단서를 찾는 제한적인 기능이다. 서버 호출 수식을 저장하지 않는다. 한자로만 쓴 일본어, 번체 중국어, 혼합 언어, 다른 언어 속 영어 단어 등은 잘못 분류될 수 있다. Microsoft 언어 감지 서비스와의 동등성은 검증하지 않았다.

## 검증 자료

한국어 Excel 16.0.20729와 BetterOffice 0.6.1에서 [125개 사례](../verification/office-oracle/xlsx-legacy-baseline.json)를 비교했다. 바이트 관련 103건은 Excel 원식을 기준으로 삼았다. 정규식 21건과 빈 문자열을 준 언어 감지 1건은 Excel 원식이 #NAME?이어서 별도 기대값으로 검증했다. `originalExcel`은 이때의 원식 실측값, `excel`은 호환 수식 기대값이다. WASM도 정규식 원식을 지원하지 않으며 언어 감지 원식에서 계산값을 얻지 못했다. 호환 수식 125건은 Excel 재계산과 WASM 저장·재열기에서 기대값과 일치했다.

- [기능 테스트](../tests/xlsx/legacy-functions.test.mjs)에서 입력 제한, 셀 변경, 인접 셀 보호, 로컬 언어 추정과 재열기를 확인한다.
- Windows에서 `verification/office-oracle/capture-xlsx-gallery.ps1 -Group legacy`로 독립 Excel 세션에 합성 문서를 읽기 전용으로 열어 확인한다.
- [화면 테스트](../verification/xlsx/integer-functions.spec.mjs)에서 키보드 선택, 좁은 폭, 저장과 재열기를 확인한다.

Microsoft 참고 문서는 [LEFTB](https://support.microsoft.com/en-us/excel/functions/left-function), [RIGHTB](https://support.microsoft.com/en-us/excel/functions/right-function), [MIDB](https://support.microsoft.com/en-us/excel/functions/mid-function), [LENB](https://support.microsoft.com/en-us/excel/functions/len-function), [REPLACEB](https://support.microsoft.com/en-us/excel/functions/replace-function), [SEARCHB](https://support.microsoft.com/en-us/excel/functions/search-function), [REGEXTEST](https://support.microsoft.com/en-us/excel/functions/regextest-function), [REGEXEXTRACT](https://support.microsoft.com/en-us/excel/functions/regexextract-function), [REGEXREPLACE](https://support.microsoft.com/en-us/excel/functions/regexreplace-function), [DETECTLANGUAGE](https://support.microsoft.com/en-us/excel/functions/detectlanguage-function)이다.
