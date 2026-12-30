# DOCX-471~480 그림 앵커 좌표

## 사용 방법

1. 본문 그림을 클릭하고 **그림 → 배치 → 그림 위치**를 연다. 대상이 불분명하면 본문 그림 목록에서 직접 고른다. 선택을 바꾸면 해당 그림의 원래 설정을 불러온다.
2. 가로는 열·페이지·문자·여백, 세로는 문단·줄·페이지 중에서 기준을 고른다. 위치는 pt로 입력한다. 음수는 왼쪽 또는 위쪽으로 이동한다. 파란 점에서 그림 왼쪽 위까지의 이동을 예시로 보여 준다.
3. **텍스트와 함께 이동**은 문단 기준으로 전환하며, 줄 기준을 이미 사용 중이면 유지한다. 가로 기준은 그대로 둔다. **페이지 위치 고정**은 가로와 세로 모두 페이지를 기준으로 한다. 기준 변경 시 수치는 유지하므로 새 기준에 맞게 거리를 조정한다. 앵커 문단이 다른 쪽으로 넘어가면 그림도 해당 쪽으로 넘어갈 수 있다.
4. **앵커 잠금**을 선택하면 그림을 현재 문단에 연결한 채로 잠근다. 잠긴 그림의 위치를 바꾸려면 먼저 잠금을 해제한다. **변경 초기화**는 현재 그림의 원래 설정을 불러오며 Esc로 취소할 수 있다.
5. **위치 사본 저장**을 누르면 선택한 그림의 설정만 반영한 DOCX 파일을 받는다. 글자처럼 배치된 그림은 사각형 감싸기와 양쪽 본문 흐름을 사용하는 부동 그림으로 전환한다. 기본 위치는 열·문단 기준 0pt다.

## 기록과 보존

- [가로 위치](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.drawing.wordprocessing.horizontalposition?view=openxml-3.0.1)와 [세로 위치](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.drawing.wordprocessing.verticalposition?view=openxml-3.0.1)의 기준은 각 축의 `relativeFrom`에 기록한다. [위치 오프셋](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.drawing.wordprocessing.positionoffset?view=openxml-3.0.1)은 1pt당 12,700 EMU로 반올림해 저장하며 부호 있는 32비트 정수 범위를 검사한다.
- 기존 부동 그림의 감싸기, 크기, 상대 높이와 겹침 설정은 유지한다. 정렬·백분율 등 직접 지원하지 않는 축은 **기존 설정 유지**로 표시한다. 새 기준을 선택하면 해당 축만 절대 오프셋으로 교체한다. [앵커](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.drawing.wordprocessing.anchor?view=openxml-3.0.1)의 잠금은 `locked`에 기록한다.
- 같은 이미지를 두 번 사용한 문서에서 첫 그림, 이미지 바이트와 관계 파일을 비교하고 두 번째 그림의 좌표와 잠금을 사본에서 다시 읽는다.

## 제한

보호 문서와 이동 제한이 있는 그림, 단순 좌표 방식(`simplePos` 활성), 변경 기록·대체 콘텐츠·그룹·글상자 안의 그림, VML 및 머리글·바닥글은 대상에서 제외한다. 예시 그림은 내부 PNG·JPEG 8MB 이하를 사용한다. 큰 거리는 축소해서 표시한다. 실제 페이지 경계와 겹침, Word와 Windows 설치판의 줄바꿈 및 인쇄 결과는 별도 확인이 필요하다.
