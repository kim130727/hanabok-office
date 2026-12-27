import type { officeCommands, RibbonAction } from "./ribbonCommands";

export type RibbonEngineKey = keyof typeof officeCommands;

export interface RibbonLayoutGroup {
  title: string;
  gallery?: "shapes";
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
    // DocxRibbon groups actions by SDK id and payload, independent of translations.
    { key: "insert", label: "삽입", groups: [] },
    { key: "table", label: "표", groups: [] },
    { key: "picture", label: "그림", groups: [] },
    { key: "design", label: "디자인", groups: [] },
    { key: "layout", label: "레이아웃", groups: [] },
    { key: "review", label: "검토", groups: [] },
    { key: "view", label: "보기", groups: [] },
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
