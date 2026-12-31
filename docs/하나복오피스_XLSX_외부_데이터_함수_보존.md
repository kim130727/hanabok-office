# XLSX-771~780 외부 큐브·데이터 함수 보존

수식 탭에서 **함수 모음 → 외부 데이터**를 열면 각 함수의 용도와 인수, 실행할 수 없는 이유를 확인할 수 있다. 하나복오피스 v0.2.0은 이 그룹의 연결 제공자를 등록하지 않는다. 웹 요청과 실시간 서버 호출을 제공하지 않으며 로컬 XPath 평가도 지원하지 않는다. 이 그룹의 호환성 등급은 10개 모두 `preserve-only`이다.

| ID | Microsoft 함수 설명 | 인수 | 실행 제한 |
| --- | --- | --- | --- |
| XLSX-771 | [CUBEMEMBER](https://support.microsoft.com/en-us/excel/functions/cubemember-function) | 연결, 구성원 식, [표시 이름] | 큐브 연결 미지원 |
| XLSX-772 | [CUBEVALUE](https://support.microsoft.com/en-us/excel/functions/cubevalue-function) | 연결, [구성원 식], … | 큐브 연결 미지원 |
| XLSX-773 | [CUBESET](https://support.microsoft.com/en-us/excel/functions/cubeset-function) | 연결, 집합 식, [표시 이름], [정렬 순서], [정렬 기준] | 큐브 연결 미지원 |
| XLSX-774 | [CUBESETCOUNT](https://support.microsoft.com/en-us/excel/functions/cubesetcount-function) | 집합 | 큐브 연결 미지원 |
| XLSX-775 | [CUBERANKEDMEMBER](https://support.microsoft.com/en-us/excel/functions/cuberankedmember-function) | 연결, 집합 식, 순위, [표시 이름] | 큐브 연결 미지원 |
| XLSX-776 | [CUBEMEMBERPROPERTY](https://support.microsoft.com/en-us/excel/functions/cubememberproperty-function) | 연결, 구성원 식, 속성 | 큐브 연결 미지원 |
| XLSX-777 | [CUBEKPIMEMBER](https://support.microsoft.com/en-us/excel/functions/cubekpimember-function) | 연결, KPI 이름, KPI 속성, [표시 이름] | 큐브 연결 미지원 |
| XLSX-778 | [RTD](https://support.microsoft.com/en-us/excel/functions/rtd-function) | 프로그램 ID, 서버, 항목 1, [항목 2], … | 실시간 데이터 서버 미지원 |
| XLSX-779 | [WEBSERVICE](https://support.microsoft.com/en-us/excel/functions/webservice-function) | URL | 웹 요청 차단 |
| XLSX-780 | [FILTERXML](https://support.microsoft.com/en-us/excel/functions/filterxml-function) | XML, XPath | XPath 미지원 |

## 문서 열기와 저장

- 기존 통합 문서에서는 감지한 함수 이름과 저장값이 오래되었을 가능성을 알린다. 함수 모음은 인수 입력과 삽입을 차단한다. 수식 입력줄 등 다른 편집 경로에서 새 외부 데이터 수식을 입력해도 저장 단계에서 막는다.
- [외부 수식 검사](../src/adapters/office/xlsxExternalFunctions.js)는 워크시트, 통합 문서의 정의된 이름, 표의 계산 열과 합계 수식을 읽는다. 함수 이름에 붙은 `_xlfn.` 등의 접두사와 대소문자는 감지 단계에서만 정규화한다. 큰따옴표 안의 문자열과 따옴표로 감싼 시트 이름은 호출로 세지 않는다.
- 일반 셀은 계속 편집할 수 있다. 저장 전에는 XML을 디코딩한 수식 원문, 부품 경로와 셀 주소, 공유 수식 정보, 저장값의 형식과 내용을 대조한다. 주소나 수식, 저장값이 바뀌면 편집본 다운로드와 원본 저장을 중단한다. ExcelJS 기반 시트 변환과 CSV 가져오기도 교체 전 같은 검사를 거친다.
- 차단되면 해당 변경을 실행 취소한 후 다시 저장한다. 원본 파일은 **파일 → 원본 다운로드**로 받을 수 있다. 이 검사는 외부 관계나 손상된 패키지를 거부하는 기존 열기 정책을 완화하지 않는다.

## 확인 범위

1. [합성 통합 문서](../verification/office-oracle/xlsx-external-cases.mjs)에는 실제 연결 정의나 서비스 주소가 없다. 숫자, 문자열, 오류는 보존 여부를 확인하려고 넣은 값이다. [테스트](../tests/xlsx/external-functions.test.mjs)는 고정 버전 WASM에서 다른 셀을 편집하고 두 번 저장·재열기한다. 10종을 사용한 수식 11개의 원문과 캐시를 대조하고 수식 삭제, 변경, 이동, 새 호출, 저장값 손실을 검사한다.
2. Windows에서 저장소 루트의 `verification/office-oracle/capture-xlsx-external.ps1`을 실행하면 [검증용 파일](../verification/office-oracle/write-xlsx-external.mjs)을 생성한다. 모든 호출은 `IF(FALSE,외부함수,0)`의 실행되지 않는 분기에 넣는다. 한국어 Excel 16.0.20729에서 WASM 편집본을 읽기 전용으로 열어 10개 수식과 반환값 0을 확인했다. Excel 수식 입력줄에서 생략되는 `_xlfn.`은 OOXML 비교에서 별도로 확인한다.
3. [화면 테스트](../verification/xlsx/integer-functions.spec.mjs)는 웹과 데스크톱 빌드에서 키보드 선택, 360px 화면, 삽입 거부와 경고 표시, 일반 셀 편집 후 다운로드·재열기를 검증한다. 기존 외부 수식을 덮어쓴 뒤에는 편집본 다운로드가 차단되고 원본 다운로드 결과가 입력 파일과 바이트 단위로 같았다. 시험 중 브라우저에서 외부 호스트로 보낸 HTTP 요청은 없었다.

실제 제공자 연결과 실시간 결과 계산, 다른 Excel 빌드, Windows 설치판은 검증 범위에 포함하지 않았다. 수식과 저장값이 보존되어도 참조 데이터가 바뀌면 저장값과 실제 결과가 다를 수 있다.
