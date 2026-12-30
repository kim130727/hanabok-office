# DOCX 콘텐츠 컨트롤 상세 (DOCX-601~610)

편집 가능한 DOCX를 열고 **개발 → 컨트롤 → 콘텐츠 컨트롤**을 선택한다. 키보드로 버튼에서 Enter를 누르면 편집 대상으로 이동한다. Esc로 취소할 수 있다. **컨트롤 사본 저장**을 누른 뒤 내려받은 사본을 열어 후속 작업을 진행한다. 변경은 한 번에 한 컨트롤에 적용한다.

## 텍스트와 입력 정책

1. 새 텍스트 컨트롤을 선택하고 삽입할 본문 문단과 태그를 지정한다. 문단 끝에 컨트롤이 들어간다. 같은 태그가 있으면 경고한다. 기존 컨트롤은 목록에서 제목과 ID로 구별한다.
2. 자리 표시자는 값이 없을 때 보여 줄 안내 문구다. 용어집의 항목을 참조하며 입력값에 포함하지 않는다. 기본값을 입력해 두고 **기본값 적용**을 누르면 실제 값에 복사한다.
3. 필수 입력이면 공백뿐인 값과 빈 값을 저장할 수 없다. 글자 수 제한은 비워 놓거나 1~32767 사이의 정수를 입력한다. 결합 문자와 이모지를 포함해 눈에 보이는 글자 단위로 기본값과 각 입력값을 검사한다.
4. 기본값·필수 여부·글자 수 제한은 하나복오피스의 이 창에서 검사한다. 사본의 `w:sdtPr`에 `urn:hanabok:office:control:1` 확장 속성으로 저장한다. 다른 프로그램에서는 이 정책을 무시하거나 다시 저장할 때 제거할 수 있다.

## 잠금과 삭제

| 읽기 전용 | 컨트롤 삭제 허용 | 저장되는 잠금 | 결과 |
|---|---|---|---|
| 해제 | 선택 | 없음 | 입력과 제거 허용 |
| 해제 | 해제 | sdtLocked | 내용 편집 허용, 컨트롤 제거 차단 |
| 선택 | 선택 | contentLocked | 입력 차단, 컨트롤 제거 허용 |
| 선택 | 해제 | sdtContentLocked | 입력과 제거 차단 |

기존 잠금을 해제하려면 설정을 바꿔 사본을 저장한 뒤 다시 연다. 삭제가 허용된 텍스트 컨트롤에서 **기존 내용을 남기고 컨트롤만 제거**를 선택하면 저장된 글자와 서식이 남는다. 자리 표시자 문구는 남지 않는다.

## 반복 섹션과 XML 연결

- 새 반복 섹션은 선택한 문단 뒤에 넣는다. 항목을 추가하면 기본값으로 시작한다. 마지막 항목부터 삭제하며 최소 한 개를 남긴다. 기존 항목의 ID를 유지하고 새 항목에는 본문에서 사용하지 않는 ID를 준다.
- XML 매핑이 있으면 문서의 내부 관계, 저장소 ID와 단순한 절대 경로를 확인한다. 원본이 없거나 해당 경로에 노드가 없는 경우를 구분한다. 연결된 컨트롤은 보기만 지원하며 원본 XML을 수정하거나 외부 주소에 접속하지 않는다.
- 한 개의 텍스트 실행 영역으로 된 일반 텍스트와 항목별 한 문단의 단순 반복 섹션이 대상이다. 중첩된 구조, 복합 서식, 식별자 충돌은 편집을 막는다. 문서 보호나 변경 추적이 켜져 있으면 이 기능을 사용할 수 없다.

## 참고와 검증

Microsoft의 [콘텐츠 컨트롤](https://learn.microsoft.com/en-us/office/client-developer/word/content-controls-in-word), [잠금 값](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.wordprocessing.lockingvalues?view=openxml-3.0.1), [자리 표시자](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.wordprocessing.sdtplaceholder?view=openxml-3.0.1), [XML 연결](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.wordprocessing.databinding)을 참고했다.

[단위 테스트](../tests/docx/controls.test.mjs)와 [저장 및 재열기 테스트](../verification/docx/controls.spec.mjs)에서 입력 정책, 잠금과 문서 구성 요소 보존, 반복 항목 ID, XML 연결을 확인한다. 실제 Word 및 Windows 설치판과의 상호 운용은 미검증이다.
