# XLSX-781~790 버전별 고급 함수 호환

**수식 → 함수 모음 → 버전별 고급**에서 함수를 선택한다. 함수명은 Microsoft의 설명으로 연결된다. 같은 그룹 안에서도 실제로 계산할 수 있는 항목과 수식 및 저장값만 보존하는 항목을 구분한다.

| ID | 함수 | 입력 순서 | 하나복오피스 지원 범위 |
| --- | --- | --- | --- |
| XLSX-781 | [ENCODEURL](https://support.microsoft.com/en-us/excel/functions/encodeurl-function) | 문자열 또는 셀 | 문자열 인코딩 |
| XLSX-782 | [STOCKHISTORY](https://support.microsoft.com/en-us/excel/functions/stockhistory-function) | 종목, 시작일, [종료일], [간격], [머리글], [속성…] | 시세 요청 없이 보존 |
| XLSX-783 | [IMAGE](https://support.microsoft.com/en-us/excel/functions/image-function) | 원본, [대체 텍스트], [크기], [높이], [너비] | 이미지 다운로드 없이 보존 |
| XLSX-784 | [TRANSLATE](https://support.microsoft.com/en-us/excel/functions/translate-function) | 텍스트, [원본 언어], [대상 언어] | 번역 서비스 호출 없이 보존 |
| XLSX-785 | [GROUPBY](https://support.microsoft.com/en-us/excel/functions/groupby-function) | 행 키, 값, 집계 함수, 0, 0 | 행별 집계 |
| XLSX-786 | [PIVOTBY](https://support.microsoft.com/en-us/excel/functions/pivotby-function) | 행 키, 열 키, 값, 집계 함수, 0, 0, , 0 | 행과 열별 집계 |
| XLSX-787 | [TRIMRANGE](https://support.microsoft.com/en-us/excel/functions/trimrange-function) | 범위, [행 정리], [열 정리] | 가장자리의 빈 행과 열 제외 |
| XLSX-788 | [GETPIVOTDATA](https://support.microsoft.com/en-us/excel/functions/getpivotdata-function) | 데이터 필드, 피벗 테이블, [필드, 항목…] | 피벗 테이블 조회 없이 보존 |
| XLSX-789 | [FIELDVALUE](https://support.microsoft.com/en-us/excel/functions/fieldvalue-function) | 값, 필드 이름 | 연결 데이터 조회 없이 보존 |
| XLSX-790 | [ISERROR](https://support.microsoft.com/en-us/excel/functions/is-functions) | 오류를 확인할 셀 | 같은 시트의 단일 셀 오류 검사 |

## 입력과 계산

- **ENCODEURL**은 URL을 열지 않는다. 예를 들어 `"한글 ~"`의 결과는 `%ED%95%9C%EA%B8%80%20%7E`이다. 한국어 Excel 16.0.20729는 물결표를 `%7E`로 변환하고 WASM은 그대로 두므로 `SUBSTITUTE`로 보정한다.
- **GROUPBY**와 **PIVOTBY**는 머리글과 총계가 없는 표를 만든다. 각 열의 길이가 같아야 하며 최대 256행까지 입력할 수 있다. 키 열마다 숫자 또는 텍스트 한 형식을 사용한다. 빈 키와 조건식으로 해석될 수 있는 기호는 거부한다. 값은 숫자이며 집계 방식은 SUM, COUNT, AVERAGE 중 하나다.
- **TRIMRANGE**는 행과 열에 각각 0(유지), 1(앞쪽만), 2(뒤쪽만), 3(양쪽, 기본값)을 지정할 수 있다. 내부의 빈칸과 숫자 0은 가장자리를 결정하는 과정에서 구분한다. 입력은 최대 1,024셀이다.
- **ISERROR**는 `A1`과 같은 참조만 받는다. 직접 참조한 오류 셀의 값이 `#CONNECT!` 또는 `#BLOCKED!`이면 엔진에서 텍스트로 보일 수 있다. 저장할 때 같은 워크시트의 OOXML 오류 형식(`t="e"`)을 확인해 해당 수식의 논리 결과 캐시를 TRUE로 보정한다. 동일한 문자를 직접 입력한 텍스트 셀은 오류로 바꾸지 않는다. 편집 중 표시와 저장 결과가 다를 수 있다.

### 집계 예시

A1:C5가 아래와 같을 때 `GROUPBY(A1:A5,B1:B5,SUM,0,0)`은 A의 합계 90과 B의 합계 60을 반환한다. `PIVOTBY(A1:A5,C1:C5,B1:B5,SUM,0,0,,0)`은 A행에서 X와 Y의 합계가 각각 60과 30이고, B행에서 각각 40과 20인 표를 만든다.

| A | B | C |
| --- | ---: | --- |
| A | 10 | X |
| B | 20 | Y |
| A | 30 | Y |
| B | 40 | X |
| A | 50 | X |

WASM에서는 배열 결과의 첫 셀만 기록될 수 있어 각 결과 셀마다 INDEX 수식을 넣는다. 설치된 Excel에서 GROUPBY, PIVOTBY, TRIMRANGE를 직접 호출하면 `#NAME?`가 발생했다. 해당 버전에서는 IFERROR를 통해 SUMIFS, COUNTIFS, AVERAGEIFS와 원본 셀 참조로 계산한다. 값이 없는 교차 항목은 빈 문자열이다.

입력 시 결과의 크기와 대체 수식이 참조하는 키 위치를 정한다. 값 변경은 다시 계산되지만 키의 순서나 종류, 바깥쪽 빈 범위가 달라지면 수식을 다시 입력해야 한다. 출력은 256행·256열 이내에서 총 1,024셀까지다. 입력과 출력이 겹치거나 첫 셀 이외의 출력 위치에 기존 내용이 있으면 기록을 중단한다.

## 원문 보존과 검증

- [외부 함수 보존 정책](./하나복오피스_XLSX_외부_데이터_함수_보존.md)을 STOCKHISTORY, IMAGE, TRANSLATE, GETPIVOTDATA, FIELDVALUE에도 적용한다. 삽입과 실행을 거부하며 다른 셀을 편집할 때 기존 수식이나 저장값이 달라지면 저장을 중단한다. 이 5종은 구현 지표에서 제외한다.
- [합성 표본](../verification/office-oracle/xlsx-version-cases.mjs)과 [자동 테스트](../tests/xlsx/version-functions.test.mjs)로 WASM 저장·재열기, 일반 문자열과 오류 구분, 입력 변경, 범위 보호를 확인한다.
- Windows의 저장소 루트에서 `verification/office-oracle/capture-xlsx-version.ps1`을 실행하면 한국어 Excel로 WASM 편집본을 다시 계산한다. Excel 16.0.20729에서 인코딩 103개, 행별 집계 12개, 교차 집계 27개, 범위 정리 25개, 오류 판정 4개로 총 171개의 결과가 일치했다. 보존 전용 5종은 실행되지 않는 IF 분기에서 수식 입력줄과 대조했다. 실제 서비스는 호출하지 않았다.
- [화면 검사](../verification/xlsx/integer-functions.spec.mjs)는 키보드 이동, 360px 폭, 지원 범위 안내와 선택 상태, 미리보기, 기존 셀 보호, 저장·재열기를 확인한다. 최신 함수가 기본 제공되는 다른 Excel 빌드와 Windows 설치판은 미확인이다.
