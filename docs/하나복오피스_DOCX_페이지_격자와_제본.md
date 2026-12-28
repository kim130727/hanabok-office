# DOCX 페이지 격자와 제본

**레이아웃 → 페이지 설정 → 격자와 제본**에서 대상 구역을 고른 후 변경할 값만 입력한다. 빈 입력란에는 현재 값이 회색으로 표시된다. **페이지 적용 사본 저장**으로 내려받은 문서를 다시 열어 확인한다. Esc와 취소는 원본을 변경하지 않고 닫으며, 입력 초기화는 저장 전 변경을 모두 해제한다.

## 문서와 구역의 적용 범위

| 항목 | 적용 방법 |
| --- | --- |
| DOCX-361 책 접기 여백 | 문서 전체의 책 접기 인쇄 방식을 지정하고 선택한 구역의 제본 여백을 pt로 입력한다. |
| DOCX-362 우측 제본 | 구역의 제본 위치를 오른쪽으로 설정한다. 왼쪽으로 되돌릴 수 있다. |
| DOCX-363 상단 제본 | 문서 전체의 제본 위치를 위로 바꾼다. 책 접기·맞쪽 여백과 함께 지정할 수 없다. 역방향 책 접기나 한 장에 두 페이지 설정이 있는 문서는 기존 인쇄 방식을 보존한다. |
| DOCX-364 첫 장 별도 여백 | 첫 장이 이미 구역으로 분리되어 있으면 1구역의 여백을 수정한다. 분리되어 있지 않으면 첫 장의 마지막 문단을 골라 앞부분에 별도 여백을 지정한다. |
| DOCX-365~366 격자 | 문자 피치는 기본 글자 크기와의 차이를 1/4096pt 단위로 기록한다. 줄 피치는 1/20pt 단위다. 문자 피치만 입력하고 기존 줄 피치가 없으면 18pt를 쓴다. |
| DOCX-367~370 세로 맞춤 | 선택한 구역의 본문을 위·가운데·아래에 맞추거나 세로로 분산한다. |

제본 방식은 문서 전체에 적용된다. 나머지 설정은 선택한 구역에만 기록한다. 구역별 입력을 시작한 뒤 대상 구역을 바꾸려면 먼저 초기화한다. 문서 격자를 따를지는 **홈 → 줄간격 → 문단 간격 세부 설정**에서도 지정할 수 있다.

## 예시와 제한

첫 문단이 표지인 문서에서 그 문단을 마지막 문단으로 선택하고 위 여백에 96pt를 입력한다. 저장한 사본의 다음 문단은 새 페이지에서 시작한다. 원래 위 여백이 72pt였다면 다음 구역은 72pt를 유지한다. 표지 쪽에는 기존 첫 페이지 머리글·바닥글 정책과 페이지 시작 번호를 남긴다.

- 구역 경계를 사용자가 정한다. 실제 조판에 따라 선택한 부분이 한 페이지를 넘을 수 있다. 표 내부나 직접 줄바꿈 또는 변경 추적이 있는 문단은 첫 장 경계로 선택하지 않는다.
- 구역 여백과 제본 폭을 적용해 본문 영역이 남는지 검사한다. 미리보기는 용지와 본문 영역, 제본 방향, 격자 및 세로 맞춤 예시를 그린다. 용지 정보가 없는 경우 A4와 기본 여백 72pt, 기본 글자 크기를 찾을 수 없는 경우 11pt를 기준으로 삼는다.
- 보호 문서와 구역 변경 이력이 있는 문서는 편집을 차단한다. 설치판과 Word의 실제 페이지 나눔, 글꼴별 위치, 프린터의 책자 인쇄는 별도 확인이 필요하다.
- 단위 검사는 `tests/docx/page-layout.test.mjs`, 사본 XML·재열기 검사는 `verification/docx/page-layout.spec.mjs`를 사용한다.

## 형식 참고

Microsoft의 [문자 피치](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.wordprocessing.docgrid.characterspace?view=openxml-3.0.1), [줄 피치](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.wordprocessing.docgrid.linepitch?view=openxml-3.0.1), [상단 제본](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.wordprocessing.gutterattop?view=openxml-3.0.1), [세로 맞춤](https://learn.microsoft.com/en-us/dotnet/api/documentformat.openxml.wordprocessing.verticaljustificationvalues?view=openxml-3.0.1) 설명을 참조했다.
