import type { officeCommands, RibbonAction } from "./ribbonCommands";

export type RibbonEngineKey = keyof typeof officeCommands;

export interface RibbonLayoutGroup {
  title: string;
  gallery?: "shapes";
  menu?: "direction" | "selection" | "transform";
  /** Visual style for rendering buttons in this group */
  layout?: "compact-rows" | "style-gallery" | "large-buttons";
  /** Labels referencing actions in `officeCommands[engine]` */
  actionLabels: readonly string[];
}

export interface RibbonTabSpec {
  key: string;
  label: string;
  groups: readonly RibbonLayoutGroup[];
}

/**
 * MS Office(Word / Excel / PowerPoint)의 익숙한 탭·그룹 배치에 맞춰
 * 현재 엔진에서 실제로 지원·연결된 명령만 1:1 매핑한 레이아웃 정의.
 * (독자적인 하나복 네이비 디자인과 MIT Lucide 아이콘만 사용)
 */
export const RIBBON_TAB_LAYOUTS: Record<RibbonEngineKey, readonly RibbonTabSpec[]> = {
  "betteroffice-docx": [
    {
      key: "home",
      label: "홈",
      groups: [], // HomeRibbon uses SDK ids and arguments.
    },
    {
      key: "insert",
      label: "삽입",
      groups: [
        {
          title: "페이지",
          layout: "large-buttons",
          actionLabels: ["페이지 나누기", "구역 나누기", "연속 구역 나누기"],
        },
        {
          title: "표",
          layout: "compact-rows",
          actionLabels: [
            "표 2×2",
            "표 3×3",
            "표 4×4",
            "표 위에 행 추가",
            "표 아래 행 추가",
            "표 왼쪽 열 추가",
            "표 오른쪽 열 추가",
            "표 행 삭제",
            "표 열 삭제",
            "셀 병합",
            "셀 분할",
            "표 전체 테두리",
            "표 테두리 없음",
          ],
        },
        {
          title: "그림",
          layout: "compact-rows",
          actionLabels: [
            "그림",
            "그림 글자처럼 취급",
            "그림 어울림",
            "그림 위/아래",
            "그림 글 뒤로",
            "그림 글 앞으로",
            "그림 속성",
          ],
        },
        {
          title: "링크·참조",
          layout: "large-buttons",
          actionLabels: ["링크", "목차", "메모"],
        },
      ],
    },
    {
      key: "table",
      label: "표",
      groups: [
        { title: "구조", menu: "selection", actionLabels: [] },
        { title: "셀", actionLabels: ["셀 병합", "셀 분할"] },
        { title: "행·열", actionLabels: ["표 위에 행 추가", "표 아래 행 추가", "표 왼쪽 열 추가", "표 오른쪽 열 추가", "표 행 삭제", "표 열 삭제"] },
        { title: "테두리", actionLabels: ["표 전체 테두리", "표 테두리 없음"] },
      ],
    },
    {
      key: "picture",
      label: "그림",
      groups: [
        { title: "서식", menu: "transform", actionLabels: [] },
        { title: "배치", actionLabels: ["그림 글자처럼 취급", "그림 어울림", "그림 위/아래", "그림 글 뒤로", "그림 글 앞으로"] },
        { title: "속성", actionLabels: ["그림 속성"] },
      ],
    },
    {
      key: "design",
      label: "디자인",
      groups: [
        {
          title: "문서 서식",
          layout: "style-gallery",
          actionLabels: ["본문", "제목 1", "제목 2", "제목 3"],
        },
        {
          title: "단락 간격",
          layout: "compact-rows",
          actionLabels: ["줄간격 1.0", "줄간격 1.15", "줄간격 1.5", "줄간격 2.0", "단락 간격"],
        },
        {
          title: "페이지 배경",
          layout: "large-buttons",
          actionLabels: ["워터마크"],
        },
      ],
    },
    {
      key: "layout",
      label: "레이아웃",
      groups: [
        {
          title: "페이지 설정",
          layout: "large-buttons",
          actionLabels: ["페이지 설정", "페이지 나누기", "구역 나누기", "연속 구역 나누기"],
        },
        {
          title: "단락",
          layout: "compact-rows",
          actionLabels: ["들여쓰기", "내어쓰기", "단락 간격"],
        },
        {
          title: "방향", menu: "direction", actionLabels: [],
        },
        {
          title: "정렬·배치",
          layout: "compact-rows",
          actionLabels: [
            "그림 글자처럼 취급",
            "그림 어울림",
            "그림 위/아래",
            "그림 글 뒤로",
            "그림 글 앞으로",
          ],
        },
      ],
    },
    {
      key: "review",
      label: "검토",
      groups: [
        {
          title: "메모",
          layout: "large-buttons",
          actionLabels: ["메모"],
        },
        {
          title: "변경 내용",
          layout: "compact-rows",
          actionLabels: ["이전 변경", "다음 변경", "변경 승인", "변경 거부"],
        },
      ],
    },
    {
      key: "view",
      label: "보기",
      groups: [
        {
          title: "표시",
          layout: "large-buttons",
          actionLabels: ["표 눈금선"],
        },
        {
          title: "확대/축소",
          layout: "compact-rows",
          actionLabels: ["75%", "100%", "125%", "150%"],
        },
        {
          title: "탐색·출력",
          layout: "large-buttons",
          actionLabels: ["찾기", "바꾸기", "PDF / 인쇄"],
        },
      ],
    },
  ],

  "betteroffice-xlsx": [
    {
      key: "home",
      label: "홈",
      groups: [], // HomeRibbon uses SDK ids and arguments.
    },
    {
      key: "insert",
      label: "삽입",
      groups: [
        {
          title: "행·열",
          layout: "compact-rows",
          actionLabels: ["위에 행", "아래에 행", "행 삭제", "왼쪽에 열", "오른쪽에 열", "열 삭제"],
        },
        {
          title: "시트 관리",
          layout: "compact-rows",
          actionLabels: ["시트 추가", "시트 이름 변경", "시트 삭제", "시트 왼쪽 이동", "시트 오른쪽 이동"],
        },
      ],
    },
    {
      key: "review",
      label: "검토",
      groups: [
        {
          title: "검색·검토",
          layout: "large-buttons",
          actionLabels: ["찾기 및 바꾸기", "변경 제안"],
        },
      ],
    },
    {
      key: "view",
      label: "보기",
      groups: [
        {
          title: "확대/축소",
          layout: "compact-rows",
          actionLabels: ["75%", "100%", "125%", "150%"],
        },
        {
          title: "내보내기·인쇄",
          layout: "large-buttons",
          actionLabels: ["PNG 내보내기", "PDF / 인쇄"],
        },
      ],
    },
  ],

  "betteroffice-pptx": [
    {
      key: "home",
      label: "홈",
      groups: [], // HomeRibbon uses SDK ids and arguments.
    },
    {
      key: "insert",
      label: "삽입",
      groups: [
        {
          title: "슬라이드",
          layout: "large-buttons",
          actionLabels: ["새 슬라이드", "슬라이드 복제", "슬라이드 삭제"],
        },
        {
          title: "텍스트·그림",
          layout: "large-buttons",
          actionLabels: ["텍스트 상자", "그림"],
        },
        {
          title: "도형",
          gallery: "shapes",
          layout: "compact-rows",
          actionLabels: ["사각형", "둥근 사각형", "타원", "삼각형", "마름모", "오각형"],
        },
        {
          title: "표",
          layout: "compact-rows",
          actionLabels: ["표 아래 행", "표 오른쪽 열", "표 행 삭제", "표 열 삭제"],
        },
      ],
    },
    {
      key: "design",
      label: "디자인",
      groups: [
        {
          title: "도형 채우기",
          layout: "compact-rows",
          actionLabels: ["네이비 채우기", "민트 채우기", "채우기 없음"],
        },
        {
          title: "윤곽선",
          layout: "compact-rows",
          actionLabels: ["네이비 윤곽선", "윤곽선 없음"],
        },
        {
          title: "배치 순서",
          layout: "compact-rows",
          actionLabels: ["맨 앞으로", "앞으로", "뒤로", "맨 뒤로"],
        },
      ],
    },
    {
      key: "review",
      label: "검토",
      groups: [
        {
          title: "검토",
          layout: "large-buttons",
          actionLabels: ["변경 제안"],
        },
      ],
    },
    {
      key: "view",
      label: "보기",
      groups: [
        {
          title: "확대/축소",
          layout: "compact-rows",
          actionLabels: ["화면 맞춤", "75%", "100%", "125%", "150%"],
        },
        {
          title: "내보내기",
          layout: "large-buttons",
          actionLabels: ["PNG 내보내기"],
        },
      ],
    },
  ],
};

/**
 * 엔진의 `officeCommands[engine]` 전체 액션에서 label -> RibbonAction 맵을 생성한다.
 */
export function buildActionLookup(
  engineGroups: Record<string, readonly RibbonAction[]>,
): Map<string, RibbonAction> {
  const map = new Map<string, RibbonAction>();
  for (const list of Object.values(engineGroups)) {
    for (const action of list) {
      map.set(action[0], action);
    }
  }
  return map;
}
