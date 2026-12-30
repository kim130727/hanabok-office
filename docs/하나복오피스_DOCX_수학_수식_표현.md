# DOCX 수학 수식 표현 (DOCX-641~650)

편집 가능한 DOCX에서 **삽입 → 수식 → 수식 갤러리**를 연다. 새 수식의 기준 문단과 배치를 고르고 미리보기를 확인한 뒤 **수식 사본 저장**을 누른다. 사본을 다시 열어 **편집 대상**에서 해당 수식을 고르면 원래 위치에서 내용을 바꿀 수 있다.

| 기능 | 조작 | 사본의 OMML |
| --- | --- | --- |
| DOCX-641~642 | 상하 첨자와 좌측 첨자를 전환해도 기준 식과 두 첨자는 유지된다. | `m:sSubSup`은 기준 식이 먼저, `m:sPre`는 두 첨자가 먼저 온다. |
| DOCX-643 | 괄호에서 자동 크기를 지정하거나 분수에서 자동 크기 괄호 쌍을 선택한다. | `m:dPr`에 양쪽 기호와 `m:grow`, `m:shp`를 기록한다. |
| DOCX-644~645 | 분자와 분모를 입력한다. 이항계수는 분수선을 숨기고 소괄호를 선택한다. | `m:f`의 `m:type`은 선이 있을 때 `bar`, 숨기면 `noBar`다. |
| DOCX-646 | 제곱근은 차수를 숨긴다. 표시를 선택하면 차수를 입력한다. | 숨길 때 `m:degHide`를 켜고 `m:deg`는 비운다. |
| DOCX-647~648 | 텍스트를 일반 텍스트, 정상 수학 글꼴, 기울임 중에서 선택한다. | `m:nor` 또는 `m:sty`의 `p`와 `i`를 구분하며 앞뒤 공백을 유지한다. |
| DOCX-649~650 | 인라인은 선택 문단 끝에, 독립 수식은 바로 다음 새 문단 가운데에 넣는다. | 전자는 문단에 `m:oMath`를 추가한다. 후자는 새 `w:p`에 `m:oMathPara`로 감싼 수식을 넣는다. |

## 보존과 검증 범위

- 저장 대상은 본문의 일반 문단이다. 기존 수식을 편집할 때 해당 수식만 교체하고 배치와 문단 속성을 유지한다. 다른 위치로 이동하거나 기존 문단을 분할하지 않는다.
- 입력값은 한 항목당 500자까지다. 첨자, 분자, 분모, 표시하는 차수는 비워 둘 수 없다. 분수의 자동 크기 괄호 외에 새로 입력하는 인수는 한 줄 텍스트로 받는다.
- 다시 만들어도 요소와 속성이 유지되는 수식만 수정한다. 별도 글자 서식, 지원하지 않는 중첩 요소, 숨겨진 차수의 기존 값 등이 있으면 보존 전용으로 처리한다.
- 단위 테스트는 `tests/docx/math-structure.test.mjs`, 브라우저 검증은 `verification/docx/math-structure.spec.mjs`에서 수행한다. MathML 미리보기는 입력 구조 확인용이다. 실제 Word의 글꼴, 수식 기준선, 괄호 크기와 인쇄 결과는 별도 확인이 필요하다.

요소 이름과 구조는 Microsoft의 [Office Math 문서](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.math?view=openxml-3.0.1), [왼쪽 첨자](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.math.presubsuper?view=openxml-3.0.1), [분수 형식](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.math.fractiontype?view=openxml-3.0.1), [근호 차수](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.math.hidedegree?view=openxml-3.0.1)를 참조한다.
