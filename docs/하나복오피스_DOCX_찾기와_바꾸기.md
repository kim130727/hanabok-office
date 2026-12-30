# DOCX 상세 찾기 및 바꾸기

홈 → 편집 → **상세 찾기**에서 사용한다. 기존 찾기와 바꾸기, 단축키는 그대로 둔다.

1. 찾을 내용을 입력한다. Enter와 Shift+Enter로 결과를 앞뒤로 순환한다. 현재 일치 부분은 작업창에 강조한다.
2. 대소문자, 단어 전체, 와일드카드, 직접 서식을 조합한다. 단어의 앞뒤는 한글 등 문자, 결합 기호, 숫자, 밑줄을 기준으로 판정한다. 서식은 검색어 전체에 직접 적용된 굵게, 기울임, 밑줄만 비교한다.
3. **선택 영역만**에서는 일반 본문 한 문단에서 선택한 글자만 바꾼다. 문서 선택을 식별할 수 없으면 작업창에서 문단을 고르고 글자를 직접 선택한다. 선택 내용을 확인하고 저장한다.
4. 머리글과 각주를 각각 포함할 수 있다. 여러 구역에서 참조한 같은 머리글은 한 번만 검색한다. 각주 구분선은 제외한다.
5. 바꿀 내용을 입력하고 본문 변경 건수를 확인한다. 빈 문자열은 삭제다. 현재 바꾸기 또는 모두 바꾸기로 DOCX 사본을 내려받는다. 원본에 반영하려면 사본을 먼저 확인한다.

| 입력 | 검색 규칙 |
| --- | --- |
| `^p` | 현재 문단의 끝(¶). 문단을 합치거나 경계를 넘어 바꾸지 않는다. |
| `^t` | 탭(→). 본문 탭은 일반 문자열로 바꿀 수 있다. |
| `^^` | 문자 ^ |
| `?` | 와일드카드 사용 시 한 글자. 결합 문자와 이모지를 나누지 않는다. |
| `*` | 와일드카드 사용 시 0글자 이상. 중간에서는 가장 짧게, 끝에서는 공백 전까지 찾는다. 단독 검색과 탭·문단 경계 통과는 지원하지 않는다. |
| `\?`, `\*` | 와일드카드 사용 시 물음표와 별표 자체를 찾는다. |

## 보존 범위와 검증

- DOCX-681~686은 일반 문단과 글자 런을 이어서 찾는다. 표, 텍스트 상자, 필드, 변경 기록 등 복합 문단은 건너뛴다. 스타일 상속, 전체 Word 와일드카드 문법, 정규식과 치환식은 지원하지 않는다.
- DOCX-687~688은 겹치지 않는 일치 항목 중 내용이 실제로 달라지는 일반 본문만 집계한다. 여러 런에 걸친 치환은 첫 글자의 서식을 따르며 범위 밖의 런 속성을 유지한다. 보호 또는 변경 추적 문서는 막는다.
- DOCX-689~690의 머리글과 각주는 검색 전용이다. 문서 연결을 따라 내부 파트만 읽고 사본에서 해당 파트를 보존한다.
- 검색어 160자, 바꿀 내용 500자, 일치 10,000건을 상한으로 한다. 긴 문단이나 계산량 한도를 넘으면 일부만 변경하지 않고 안내한다.
- 단위 검사는 `tests/docx/find.test.mjs`, 사본 재열기와 화면 검사는 `verification/docx/find.spec.mjs`에서 수행한다. 실제 Word와 Windows 설치판의 일치 여부는 미확인이다.

구조 참조는 Microsoft Open XML의 [문단](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.wordprocessing.paragraph?view=openxml-3.0.1), [탭](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.wordprocessing.tabchar?view=openxml-3.0.1), [글자 속성](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.wordprocessing.runproperties?view=openxml-3.0.1), [머리글 연결](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.wordprocessing.headerreference?view=openxml-3.0.1), [각주](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.wordprocessing.footnote?view=openxml-3.0.1) 문서를 따른다.
