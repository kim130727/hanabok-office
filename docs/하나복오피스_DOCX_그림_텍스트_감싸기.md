# DOCX-461~470 그림 텍스트 감싸기

## 사용 방법

1. DOCX 본문에서 그림을 클릭하고 **그림 → 감싸기 → 그림 감싸기**를 연다. 화살표 메뉴에는 기존 텍스트 배치 명령과 **위아래 감싸기**, **통과 감싸기**가 있다.
2. 본문 그림 목록에서 대상과 미리보기를 확인한다. 같은 이미지를 여러 번 넣은 경우 그림 이름과 문단 위치로 구분한다. 위치를 특정하지 못하면 직접 선택한다.
3. 감싸기 방식과 본문 방향을 고르고 위·아래·왼쪽·오른쪽 거리를 pt로 입력한다. 위아래 방식에서는 방향과 좌우 거리가 적용되지 않는다. 넓은 쪽을 고르면 본문이 들어갈 공간이 더 넓은 쪽을 쓰도록 지정한다.
4. 밀착과 통과에서는 윤곽점을 끌거나 가로·세로 좌표를 입력한다. 왼쪽 위를 0%, 오른쪽 아래를 100%로 표시한다. **점 추가**는 선택한 점과 다음 점 사이에 점을 만든다. **점 삭제**와 **사각형 복원**으로 모양을 다듬는다. 점은 3~256개이며 교차하거나 겹치는 윤곽은 저장할 수 없다.
5. **감싸기 사본 저장**은 현재 선택한 그림 하나만 변경한다. 다른 그림을 선택하면 해당 그림의 설정을 다시 읽는다. Esc로 취소하면 원본을 유지한다.

## 기록과 검증

- 글자처럼 배치된 그림은 열과 문단을 기준으로 오프셋이 0인 부동 그림으로 바꾼다. 기존 부동 그림은 가로·세로 위치, 기준, 상대 높이와 크기를 유지한다. 감싸기를 적용할 때 글 뒤 배치는 해제한다.
- [위아래 감싸기](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.drawing.wordprocessing.wraptopbottom?view=openxml-3.0.1)와 [통과 감싸기](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.drawing.wordprocessing.wrapthrough?view=openxml-3.0.1)의 속성 범위에 맞춰 거리와 방향을 기록한다. 1pt는 12,700 EMU다. [감싸기 윤곽](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.drawing.wordprocessing.wrappolygon?view=openxml-3.0.1)은 [Word의 21,600 좌표계](https://learn.microsoft.com/en-us/answers/questions/405731/unit-for-coordinates-of-points-in-wrappolygon)로 변환한다. 편집한 윤곽은 마지막 점에서 시작점으로 닫는다.
- 동일한 PNG를 두 번 사용하는 시험 문서에서 선택한 그림만 변경한다. 사본을 다시 열어 설정값과 윤곽을 확인하고 다른 그림, 원본 미디어와 관계 파일을 비교한다.

## 제한

본문의 포함된 DrawingML 그림이 대상이다. 보호 문서, 잠금, 변경 기록, 대체 콘텐츠, 그룹과 글상자 안 그림, 머리글·바닥글 및 VML은 지원하지 않는다. 감싸기 창의 이미지는 일반적인 내부 PNG·JPEG 파일 중 8MB 이하만 표시한다. 다른 경우에는 사각형 예시를 쓴다.

본문 흐름은 정해진 예시 폭에서 계산하며 큰 거리는 축소해 표시한다. 문서의 정확한 줄바꿈, 그림 자르기·회전·효과, 편집기 본문의 윤곽 반영 및 실제 Word와 Windows 설치판의 표시·인쇄는 별도 확인이 필요하다.
