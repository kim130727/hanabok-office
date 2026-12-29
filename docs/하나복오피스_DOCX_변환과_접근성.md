# DOCX 변환과 접근성

## 파일 → 열기·가져오기

편집 가능한 DOCX를 연 뒤 로컬 파일을 선택한다. 원본과 작업 중인 문서는 그대로 두고 작업창에서 내용을 확인한다. **DOCX 사본 저장**으로 내려받은 파일을 일반 열기로 다시 편집할 수 있다.

| 기능 | 지원 범위 | 제한과 복구 방법 |
| --- | --- | --- |
| DOCX-691 | DOCX·DOTX 템플릿의 일반 본문과 표 미리보기 | DOTX는 주 문서 형식을 바꿔 사본으로 저장한다. 매크로·서명과 지원하지 않는 개체가 있는 경우 원본을 유지한다. |
| DOCX-692~693 | DOCM 본문과 표 읽기 | 편집기에 전달하거나 VBA를 실행하지 않는다. 매크로와 서명을 원본에만 보존하며 변환 저장을 제공하지 않는다. |
| DOCX-694 | 기본 RTF 1의 ASCII, 유니코드 이스케이프와 줄바꿈·탭 | 글자 서식은 제외한다. 표·개체·글꼴 표·미지원 제어어는 변환을 중지한다. 원본 프로그램에서 TXT로 저장해 다시 시도한다. |
| DOCX-695 | UTF-8, UTF-16LE·BE, EUC-KR | BOM이 일치하지 않거나 해석할 수 없는 바이트가 있으면 인코딩을 다시 선택한다. |
| DOCX-696 | UTF-8 HTML·HTM의 제목과 텍스트 | 기존 DOMPurify 정제 후 텍스트와 제목 수준을 추출한다. 링크 동작, 그림, 서식, 표 구조는 가져오지 않는다. |

Word 입력은 16MB, 압축 해제 후 32MB까지다. 텍스트 입력은 1MB와 5,000문단을 한도로 한다. 보호된 문서와 확장자가 다른 Word 파일은 변환을 제한한다.

## 파일 → HTML 내보내기

DOCX-697은 본문 제목과 문단에 제목 태그와 문단 태그를 사용한다. 7~9수준은 `role="heading"`과 `aria-level`로 내보낸다. 연속된 표 머리글 행은 `thead`와 `th scope="col"`로 표시한다. 문서 제목과 본문 텍스트는 HTML 특수 문자를 이스케이프한다. 그림·링크 동작·병합·쪽 배치·글자 서식과 머리글·각주는 대상에서 제외한다.

## 검토 → 접근성 검사

- DOCX-698은 직접 지정한 개요 수준, 문단 스타일과 상위 스타일을 확인한다. 첫 제목이 1수준이 아니거나 중간 단계가 빠진 제목, 비어 있는 제목을 알린다.
- DOCX-699는 첫 행에 반복 머리글 표시가 없거나 머리글 셀이 비어 있는 표를 표시한다. 병합된 표의 실제 의미와 열·행 머리글의 대응은 직접 확인해야 한다.
- DOCX-700은 일반 본문 문단과 표의 저장 순서를 표시한다. 표는 행과 셀 순서로 읽는다. **확인할 항목만**을 선택해도 원래 순번은 유지한다. 부동 개체와 텍스트 상자, 중첩 표의 시각적 순서와 실제 화면 낭독기 출력은 별도로 검증해야 한다.

## 검증 및 참조

`tests/docx/conversion.test.mjs`와 `verification/docx/conversion.spec.mjs`에서 거부 조건, 사본 재열기, 본문 구조, 키보드와 좁은 화면을 검사한다. DOCM 검증에는 실제 매크로 대신 비실행 테스트 데이터를 넣는다.

- Microsoft Open XML의 [Word 문서 종류](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.wordprocessingdocumenttype?view=openxml-3.0.1), [개요 수준](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.wordprocessing.outlinelevel?view=openxml-3.0.1), [반복 표 머리글](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.wordprocessing.tableheader?view=openxml-3.0.1) 및 [RTF 사양 참조](https://learn.microsoft.com/en-us/openspecs/exchange_server_protocols/ms-oxrtfcp/85c0b884-a960-4d1a-874e-53eeee527ca6)
- [WHATWG 문자 인코딩](https://encoding.spec.whatwg.org/) 및 [DOMPurify](https://github.com/cure53/DOMPurify)
- W3C의 [제목 구조](https://www.w3.org/WAI/tutorials/page-structure/headings/), [표 머리글](https://www.w3.org/WAI/tutorials/tables/one-header/), [의미 있는 읽기 순서](https://www.w3.org/WAI/WCAG22/Understanding/meaningful-sequence.html)
