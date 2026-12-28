import { CollaborationStatus, type CollaborationStatusProps } from "./CollaborationStatus";
import { useRibbonHints } from "./useOfficeFocus";
import { composing, disabledReason, searchRibbon } from "../adapters/office/commandRouting";
import { VersionComparison, type VersionPort } from "./VersionComparison";
import { DraftRecovery, type RecoveryPort } from "./DraftRecovery";
import { DocumentProperties, type PropertiesPort } from "./DocumentProperties";
import { DocxRibbon } from "./DocxRibbon";
import { XlsxRibbon } from "./XlsxRibbon";
import { PptxRibbon } from "./PptxRibbon";
import { HomeRibbon, ShapeGallery } from "./HomeRibbon";
import { useEffect, useRef, useMemo, useReducer, useState } from "react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Clipboard,
  ClipboardPaste,
  Columns,
  Copy,
  Diamond,
  Download,
  Eraser,
  ExternalLink,
  FileCheck2,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  Grid,
  Highlighter,
  Image,
  IndentDecrease,
  IndentIncrease,
  Italic,
  Layers,
  Link2,
  List,
  ListOrdered,
  Loader2,
  Maximize2,
  MessageSquare,
  MousePointer2,
  Paintbrush,
  Pencil,
  Pentagon,
  Printer,
  Redo2,
  Replace,
  Save,
  Scissors,
  Search,
  Send,
  Settings2,
  ShieldAlert,
  Sparkles,
  Square,
  Strikethrough,
  Subscript,
  Superscript,
  Table2,
  Trash2,
  Triangle,
  Type,
  Underline,
  Undo2,
  WrapText,
  X,
  ZoomIn,
} from "lucide-react";
import { officeCommands, type RibbonAction } from "../adapters/office/ribbonCommands";
import {
  buildActionLookup,
  RIBBON_TAB_LAYOUTS,
  type RibbonEngineKey,
  type RibbonLayoutGroup,
} from "../adapters/office/ribbonLayouts";
import type { ChurchOfficeCommandAdapter } from "../adapters/office/commandAdapter";

export interface OfficeRibbonProps {
  docTypeBadge: string;
  badgeColorClass: string;
  title: string;
  version: number;
  engineLabel: string;
  canEdit: boolean;
  saving?: boolean;
  loading?: boolean;
  statusTone?: "idle" | "working" | "ok" | "error";
  statusMessage: string;
  commandAdapter?: ChurchOfficeCommandAdapter | null;
  downloadUrl?: string;
  onDownload?: () => void;
  versions?: VersionPort;
  recovery?: RecoveryPort;
  properties?: PropertiesPort;
  onCopy?: () => void;
  onSave?: () => void;
  onPrint?: () => void;
  onVerify?: () => void;
  onApplyFields?: () => void;
  onSubmitApproval?: () => void;
  onSwitchOnlyOffice?: () => void;
  onCreateNew?: () => void;
  onRename?: () => void;
  onDelete?: () => void;
  onClose: () => void;
  extraControls?: React.ReactNode;
  compact?: boolean;
  unsaved?: boolean;
}

/**
 * 명령 레이블/ID에 대응하는 MIT Lucide 아이콘과 색상 스와치를 반환한다.
 * (Microsoft 독점 아이콘을 사용하지 않고 100% MIT Lucide 아이콘만 사용)
 */
function getActionVisual(label: string, id: string): {
  icon?: React.ReactNode;
  swatch?: string;
  iconOnly?: boolean;
} {
  switch (id) {
    case "bold":
      return { icon: <Bold className="w-3.5 h-3.5" />, iconOnly: true };
    case "italic":
      return { icon: <Italic className="w-3.5 h-3.5" />, iconOnly: true };
    case "underline":
      return { icon: <Underline className="w-3.5 h-3.5" />, iconOnly: true };
    case "strikethrough":
      return { icon: <Strikethrough className="w-3.5 h-3.5" />, iconOnly: true };
    case "superscript":
      return { icon: <Superscript className="w-3.5 h-3.5" />, iconOnly: true };
    case "subscript":
      return { icon: <Subscript className="w-3.5 h-3.5" />, iconOnly: true };
    case "clearFormatting":
    case "clearContents":
      return { icon: <Eraser className="w-3.5 h-3.5" /> };
    case "cut":
      return { icon: <Scissors className="w-3.5 h-3.5" /> };
    case "copy":
      return { icon: <Copy className="w-3.5 h-3.5" /> };
    case "paste":
      return { icon: <ClipboardPaste className="w-3.5 h-3.5" /> };
    case "pasteAsPlainText":
    case "pastePlainText":
      return { icon: <Clipboard className="w-3.5 h-3.5" /> };
    case "paintFormat":
      return { icon: <Paintbrush className="w-3.5 h-3.5" /> };
    case "bulletList":
      return { icon: <List className="w-3.5 h-3.5" />, iconOnly: true };
    case "numberedList":
      return { icon: <ListOrdered className="w-3.5 h-3.5" />, iconOnly: true };
    case "indent":
      return { icon: <IndentIncrease className="w-3.5 h-3.5" />, iconOnly: true };
    case "outdent":
      return { icon: <IndentDecrease className="w-3.5 h-3.5" />, iconOnly: true };
    case "alignment":
    case "horizontalAlignment":
      if (label.includes("왼쪽")) return { icon: <AlignLeft className="w-3.5 h-3.5" />, iconOnly: true };
      if (label.includes("가운데")) return { icon: <AlignCenter className="w-3.5 h-3.5" />, iconOnly: true };
      if (label.includes("오른쪽")) return { icon: <AlignRight className="w-3.5 h-3.5" />, iconOnly: true };
      if (label.includes("양쪽")) return { icon: <AlignJustify className="w-3.5 h-3.5" />, iconOnly: true };
      return { icon: <AlignLeft className="w-3.5 h-3.5" /> };
    case "textWrapping":
      return { icon: <WrapText className="w-3.5 h-3.5" /> };
    case "insertTable":
    case "tableAction":
    case "tableInsert":
    case "tableDelete":
      return { icon: <Table2 className="w-3.5 h-3.5" /> };
    case "insertImage":
    case "imageWrap":
    case "imageProperties":
      return { icon: <Image className="w-3.5 h-3.5" /> };
    case "insertLink":
      return { icon: <Link2 className="w-3.5 h-3.5" /> };
    case "insertTOC":
      return { icon: <FileText className="w-3.5 h-3.5" /> };
    case "commentsSidebar":
    case "proposalsPanel":
      return { icon: <MessageSquare className="w-3.5 h-3.5" /> };
    case "find":
    case "findReplace":
      return { icon: <Search className="w-3.5 h-3.5" /> };
    case "replace":
      return { icon: <Replace className="w-3.5 h-3.5" /> };
    case "pageSetup":
      return { icon: <Settings2 className="w-3.5 h-3.5" /> };
    case "insertPageBreak":
    case "insertSectionBreakNextPage":
    case "insertSectionBreakContinuous":
      return { icon: <Columns className="w-3.5 h-3.5" /> };
    case "tableGridlines":
    case "borderPreset":
      return { icon: <Grid className="w-3.5 h-3.5" /> };
    case "print":
      return { icon: <Printer className="w-3.5 h-3.5" /> };
    case "exportPng":
      return { icon: <Download className="w-3.5 h-3.5" /> };
    case "zoom":
      return label === "화면 맞춤"
        ? { icon: <Maximize2 className="w-3.5 h-3.5" /> }
        : { icon: <ZoomIn className="w-3 h-3" /> };
    case "reviewAccept":
      return { icon: <Check className="w-3.5 h-3.5 text-emerald-600" /> };
    case "reviewReject":
      return { icon: <X className="w-3.5 h-3.5 text-rose-600" /> };
    case "insertSlide":
    case "duplicateSlide":
      return { icon: <FilePlus2 className="w-3.5 h-3.5" /> };
    case "deleteSlide":
    case "deleteObject":
    case "deleteSheet":
    case "deleteRows":
    case "deleteColumns":
      return { icon: <Trash2 className="w-3.5 h-3.5" /> };
    case "insertSheet":
    case "renameSheet":
    case "moveSheet":
      return { icon: <FileSpreadsheet className="w-3.5 h-3.5" /> };
    case "zOrder":
      return { icon: <Layers className="w-3.5 h-3.5" /> };
    case "tool":
      if (label === "선택") return { icon: <MousePointer2 className="w-3.5 h-3.5" /> };
      if (label === "텍스트 상자") return { icon: <Type className="w-3.5 h-3.5" /> };
      if (label.includes("사각형")) return { icon: <Square className="w-3.5 h-3.5" /> };
      if (label === "타원") return { icon: <Circle className="w-3.5 h-3.5" /> };
      if (label === "삼각형") return { icon: <Triangle className="w-3.5 h-3.5" /> };
      if (label === "마름모") return { icon: <Diamond className="w-3.5 h-3.5" /> };
      if (label === "오각형") return { icon: <Pentagon className="w-3.5 h-3.5" /> };
      return {};
    case "textColor":
      return {
        swatch: label.includes("빨강") ? "#dc2626" : label.includes("흰색") ? "#ffffff" : "#1b3c73",
      };
    case "highlightColor":
      return {
        icon: <Highlighter className="w-3.5 h-3.5" />,
        swatch: label.includes("노랑") ? "#fde047" : undefined,
      };
    case "fillColor":
    case "shapeFill":
      return {
        swatch: label.includes("하늘")
          ? "#e8f0fe"
          : label.includes("노랑")
          ? "#fef3c7"
          : label.includes("민트")
          ? "#44b592"
          : label.includes("네이비")
          ? "#1b3c73"
          : undefined,
      };
    case "shapeStrokeColor":
      return { swatch: label.includes("네이비") ? "#1b3c73" : undefined };
    default:
      return {};
  }
}

/**
 * 하나복오피스 MS Office 스타일 통합 리본 메뉴.
 * - 상단 하나복 네이비(#1b3c73) 탭 바(빠른 실행 저장/실행취소/다시실행 + 파일/홈/삽입/디자인/레이아웃/검토/보기 + 명령 검색)
 * - 하단 2단 그룹형 리본 패널(하단 그룹명 라벨 + 세로 구분선 + MIT Lucide 아이콘 + 워드 스타일 갤러리 카드)
 */
export function OfficeRibbon({
  docTypeBadge,
  badgeColorClass,
  title,
  version,
  engineLabel,
  canEdit,
  saving = false,
  loading = false,
  statusTone = "ok",
  statusMessage,
  commandAdapter,
  downloadUrl,
  onDownload,
  versions,
  recovery,
  properties,
  onCopy,
  onSave,
  onPrint,
  onVerify,
  onApplyFields,
  onSubmitApproval,
  onSwitchOnlyOffice,
  onCreateNew,
  onRename,
  onDelete,
  onClose,
  extraControls,
  compact = false,
  unsaved = false,
}: OfficeRibbonProps) {
  const [showRecovery, setShowRecovery] = useState(false);
  const [showProperties, setShowProperties] = useState(false);
  const [activeTab, setActiveTab] = useState<string>("home");
  const [ribbonExpanded, setRibbonExpanded] = useState(true);
  const [query, setQuery] = useState("");
  const [failure, setFailure] = useState("");
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  useEffect(() => commandAdapter?.subscribe(refresh), [commandAdapter]);

  const rawEngine = commandAdapter?.getCapabilities().engine;
  const engineKey: RibbonEngineKey | null =
    rawEngine && rawEngine !== "rhwp" && rawEngine in RIBBON_TAB_LAYOUTS
      ? (rawEngine as RibbonEngineKey)
      : null;

  const layoutTabs = engineKey ? RIBBON_TAB_LAYOUTS[engineKey].filter(tab => {
    if (tab.key === "picture") return commandAdapter?.canExecute("imageTransform", { action: "flipH" });
    if (tab.key === "table") return commandAdapter?.canExecute("tableAction", "selectTable");
    return true;
  }) : null;
  const lostContext = (activeTab === "table" || activeTab === "picture")
    && !layoutTabs?.some(tab => tab.key === activeTab);
  useEffect(() => { if (lostContext) setActiveTab("home"); }, [lostContext]);
  const actionLookup = useMemo(
    () => (engineKey ? buildActionLookup(officeCommands[engineKey]) : new Map<string, RibbonAction>()),
    [engineKey],
  );
  const allActions = useMemo(
    () => (engineKey ? (Object.values(officeCommands[engineKey]).flat() as RibbonAction[]) : []),
    [engineKey],
  );

  // MS Office 순서: 파일(좌측) -> 홈 -> 삽입 -> (디자인) -> (레이아웃) -> 검토 -> 보기
  const tabs: { key: string; label: string; isFile?: boolean }[] = layoutTabs
    ? [
        { key: "file", label: onSubmitApproval ? "파일·결재" : "파일", isFile: true },
        ...layoutTabs.map((t) => ({ key: t.key, label: t.label })),
      ]
    : [
        { key: "file", label: onSubmitApproval ? "파일·결재" : "파일", isFile: true },
        { key: "home", label: "홈" },
        ...(onVerify || onPrint ? [{ key: "review", label: "검토·서식" }] : []),
      ];

  const busy = loading || saving;
  const canUndo = canEdit && !busy && commandAdapter?.canExecute("undo");
  const canRedo = canEdit && !busy && commandAdapter?.canExecute("redo");
  const canSave = Boolean(canEdit && onSave && !busy);
  const term = engineKey ? query.trim().toLowerCase() : "";

  const searchResults = searchRibbon([...allActions,["실행 취소","undo",null],["다시 실행","redo",null]],term);
  const ribbonRoot=useRef<HTMLDivElement>(null);
  useRibbonHints(ribbonRoot);
  const latestRequest=useRef(0);
  useEffect(()=>{
    setFailure("");
    setQuery("");
    return ()=>{latestRequest.current++;};
  },[commandAdapter]);
  const reasonFor=([,id,args,viewOnly]:RibbonAction)=>
    disabledReason(commandAdapter?.getCommandState(id,args),busy,canEdit || !!viewOnly);

  const activeLayoutTab = layoutTabs?.find((t) => t.key === activeTab) ?? null;

  const run = async (label: string, id: string, args: unknown = null) => {
    const root=ribbonRoot.current;
    if(!root?.isConnected || root.closest('[hidden],[inert],[aria-hidden="true"]')) return;
    const request=++latestRequest.current;
    const allowed=canEdit || allActions.some(([,key,payload,view])=>view && key===id && payload===args);
    const reason=disabledReason(commandAdapter?.getCommandState(id,args),busy,allowed);
    setFailure(reason);
    if(reason || !commandAdapter) return;
    try {
      const result=commandAdapter.executeWithFeedback
        ? await commandAdapter.executeWithFeedback(id,args)
        : {ok:await commandAdapter.execute(id,args)};
      if(request===latestRequest.current && !result.ok) setFailure(result.reason || label+" 명령을 실행할 수 없습니다.");
    } catch {
      if(request===latestRequest.current) setFailure(label+" 명령을 실행할 수 없습니다.");
    }
  };

  const selectTab = (tab: string) => {
    latestRequest.current++;
    setQuery("");
    setFailure("");
    setActiveTab(tab);
    setRibbonExpanded(true);
  };

  const renderActionButton = (action: RibbonAction, variant: "compact" | "large" | "style-card") => {
    const [label, id, args, viewOnly] = action;
    const state = commandAdapter?.getCommandState(id, args);
    const reason=disabledReason(state,busy,canEdit || !!viewOnly);
    const disabled=!!reason;
    const active = Boolean(state?.active);
    const visual = getActionVisual(label, id);

    if (variant === "style-card") {
      const previewClass =
        label === "제목 1"
          ? "text-[13px] font-bold text-[#1b3c73]"
          : label === "제목 2"
          ? "text-[12px] font-bold text-[#21579a]"
          : label === "제목 3"
          ? "text-[11px] font-semibold text-slate-700"
          : "text-[11px] font-normal text-slate-800";
      return (
        <button
          key={label}
          type="button"
          disabled={disabled}
          aria-pressed={active}
          title={reason ? label+' · '+reason : label}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => void run(label, id, args)}
          className="px-2.5 py-1 rounded-[4px] border border-slate-200 bg-white hover:border-[#1b3c73]/60 hover:bg-[#f0f4fa] aria-pressed:border-[#1b3c73] aria-pressed:bg-[#e5edf9] disabled:opacity-40 disabled:cursor-not-allowed flex flex-col items-center justify-center min-w-[56px] h-[44px] transition-colors cursor-pointer"
        >
          <span className={`leading-tight ${previewClass}`}>가나다</span>
          <span className="text-[9px] text-slate-500 mt-0.5 leading-none">{label}</span>
        </button>
      );
    }

    if (variant === "large") {
      return (
        <button
          key={label}
          type="button"
          disabled={disabled}
          aria-pressed={active}
          title={reason ? label+' · '+reason : label}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => void run(label, id, args)}
          className="px-2 py-1 rounded-[4px] border border-transparent hover:border-[#1b3c73]/30 hover:bg-[#f0f4fa] hover:text-[#1b3c73] aria-pressed:bg-[#e5edf9] aria-pressed:border-[#1b3c73] aria-pressed:text-[#1b3c73] text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed flex flex-col items-center justify-center gap-0.5 min-w-[48px] h-[44px] transition-colors cursor-pointer"
        >
          <span className="text-[#1b3c73]">{visual.icon ?? <FileText className="w-4 h-4" />}</span>
          <span className="text-[10px] font-medium leading-tight whitespace-nowrap">{label}</span>
        </button>
      );
    }

    // Compact icon + optional label button
    const showLabel = !!term || !visual.iconOnly;
    return (
      <button
        key={label}
        type="button"
        disabled={disabled}
        aria-pressed={active}
        title={reason ? label+' · '+reason : label}
        aria-label={label}
        aria-description={reason || undefined}
        data-command={id}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => void run(label, id, args)}
        className={`shrink-0 text-[11px] font-medium rounded-[3px] ${
          showLabel ? "px-1.5 py-0.5" : "p-1"
        } text-slate-700 bg-white border border-slate-200/80 hover:border-[#1b3c73]/40 hover:bg-[#f0f4fa] hover:text-[#1b3c73] aria-pressed:bg-[#e5edf9] aria-pressed:border-[#1b3c73] aria-pressed:text-[#1b3c73] disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 transition-colors cursor-pointer`}
      >
        {visual.icon}
        {visual.swatch && (
          <span
            className="w-2.5 h-2.5 rounded-[2px] border border-slate-300 shrink-0"
            style={{ backgroundColor: visual.swatch }}
          />
        )}
        {showLabel && <span className="whitespace-nowrap">{label}</span>}
      </button>
    );
  };

  const renderLayoutGroup = (grp: RibbonLayoutGroup) => {
    if (engineKey === "betteroffice-pptx" && grp.gallery === "shapes" && commandAdapter) {
      return <RibbonSection key="shapes" label={grp.title}>
        <ShapeGallery actions={allActions} adapter={commandAdapter} locked={busy || !canEdit} run={run} />
      </RibbonSection>;
    }
    const resolved = grp.actionLabels
      .map((lbl) => actionLookup.get(lbl))
      .filter((a): a is RibbonAction => Boolean(a));
    if (resolved.length === 0) return null;

    const variant =
      grp.layout === "style-gallery"
        ? "style-card"
        : grp.layout === "large-buttons"
        ? "large"
        : "compact";

    return (
      <RibbonSection key={grp.title} label={grp.title}>
        <div
          className={
            variant === "compact"
              ? "flex flex-wrap items-center gap-1 max-w-[320px]"
              : "flex items-center gap-1"
          }
        >
          {resolved.map((action) => renderActionButton(action, variant))}
        </div>
      </RibbonSection>
    );
  };

  const ribbonPanel = !term && activeLayoutTab && activeLayoutTab.key !== "home" &&
    engineKey === "betteroffice-docx" && commandAdapter ? (
    <DocxRibbon key={activeLayoutTab.key} tab={activeLayoutTab.key} adapter={commandAdapter}
      actions={allActions} locked={busy || !canEdit} busy={busy} run={run} />
  ) : !term && activeLayoutTab && activeLayoutTab.key !== "home" &&
    engineKey === "betteroffice-xlsx" && commandAdapter ? (
    <XlsxRibbon key={activeLayoutTab.key} tab={activeLayoutTab.key} adapter={commandAdapter}
      actions={allActions} locked={busy || !canEdit} busy={busy} run={run} />
  ) : !term && activeLayoutTab && activeLayoutTab.key !== "home" &&
    engineKey === "betteroffice-pptx" && commandAdapter ? (
    <PptxRibbon key={activeLayoutTab.key} tab={activeLayoutTab.key} adapter={commandAdapter}
      actions={allActions} locked={busy || !canEdit} busy={busy} run={run} />
  ) : !term && activeLayoutTab?.key === "home" && engineKey && commandAdapter ? (
    <HomeRibbon key={engineKey} engine={engineKey} adapter={commandAdapter} actions={allActions}
      locked={busy || !canEdit} busy={busy} run={run} extras={extraControls} />
  ) : (
    <div className="px-3 py-1.5 bg-[#f8fafc] border-t border-slate-200 flex items-stretch gap-2 overflow-x-auto min-h-[66px]">
      {term ? (
        <RibbonSection label={`"${query.trim()}" 검색 결과`}>
          <div className="flex flex-wrap items-center gap-1">
            {searchResults.map((action) => renderActionButton(action, "compact"))}
            {!failure && searchResults.length===1 && reasonFor(searchResults[0]) && (
              <span role="status" className="text-xs text-slate-700">{reasonFor(searchResults[0])}</span>
            )}
            {searchResults.length === 0 && (
              <span className="text-xs text-slate-500 px-1">일치하는 명령이 없습니다.</span>
            )}
          </div>
        </RibbonSection>
      ) : activeTab === "file" ? (
        <div className="flex items-stretch gap-2">
          <RibbonSection label="문서 작업">
            <div className="flex items-center gap-1.5">
              {versions && <RibbonButton icon={<FileText className="w-3.5 h-3.5" />} label="버전" disabled={busy} onClick={versions.compare} />}
              {recovery && <RibbonButton icon={<FileText className="w-3.5 h-3.5" />} label="복구" disabled={busy} onClick={() => setShowRecovery(true)} />}
              {properties && <RibbonButton icon={<FileText className="w-3.5 h-3.5" />} label="정보" disabled={busy} onClick={() => setShowProperties(true)} />}
              {onCreateNew && (
                <RibbonButton icon={<FilePlus2 className="w-3.5 h-3.5" />} label="새 문서" onClick={onCreateNew} />
              )}
              <RibbonButton
                icon={<Save className="w-3.5 h-3.5" />}
                label={saving ? "저장 중..." : "저장"}
                primary
                disabled={!canSave}
                onClick={onSave}
              />
              {onPrint && (
                <RibbonButton
                  icon={<Printer className="w-3.5 h-3.5" />}
                  label="인쇄·PDF"
                  disabled={loading}
                  onClick={onPrint}
                />
              )}
            </div>
          </RibbonSection>

          <RibbonSection label="내보내기 · 관리">
            <div className="flex items-center gap-1.5">
              {onRename && (
                <RibbonButton
                  icon={<Pencil className="w-3.5 h-3.5" />}
                  label="이름 변경"
                  disabled={!canEdit || loading}
                  onClick={onRename}
                />
              )}
              {onCopy && canEdit && (
                <RibbonButton icon={<Download className="w-3.5 h-3.5" />} label="편집본 저장" disabled={busy} onClick={onCopy} />
              )}
              {onDownload && (
                <RibbonButton icon={<Download className="w-3.5 h-3.5" />} label="원본 다운로드" disabled={saving} onClick={onDownload} />
              )}
              {downloadUrl && (
                <a
                  href={downloadUrl}
                  className="px-2.5 py-1 rounded-[4px] border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  원본 다운로드
                </a>
              )}
              {onSwitchOnlyOffice && (
                <RibbonButton
                  icon={<ExternalLink className="w-3.5 h-3.5" />}
                  label="ONLYOFFICE 전환"
                  onClick={onSwitchOnlyOffice}
                />
              )}
              {onSubmitApproval && (
                <RibbonButton
                  icon={<Send className="w-3.5 h-3.5" />}
                  label="전자결재 상신"
                  disabled={!canEdit || loading}
                  onClick={onSubmitApproval}
                />
              )}
              {onDelete && (
                <RibbonButton
                  icon={<Trash2 className="w-3.5 h-3.5" />}
                  label="문서 삭제"
                  danger
                  disabled={!canEdit || loading}
                  onClick={onDelete}
                />
              )}
            </div>
          </RibbonSection>
        </div>
      ) : activeLayoutTab ? (
        <div className="flex items-stretch gap-2">
          {activeLayoutTab.groups.map((grp) => renderLayoutGroup(grp))}
        </div>
      ) : activeTab === "review" ? (
        <RibbonSection label="검토·서식">
          <div className="flex items-center gap-1.5">
            <RibbonButton
              icon={<FileCheck2 className="w-3.5 h-3.5" />}
              label="원본 서식 검증"
              disabled={!onVerify || loading}
              title={onVerify ? "직렬화 및 재로드 서식 보존 검증" : "현재 엔진에서 미지원"}
              onClick={onVerify}
            />
            <RibbonButton
              icon={<Printer className="w-3.5 h-3.5" />}
              label="PDF / 인쇄"
              disabled={!onPrint || loading}
              title={onPrint ? "인쇄용 PDF 미리보기" : "현재 엔진에서 미지원"}
              onClick={onPrint}
            />
            {onSwitchOnlyOffice && (
              <RibbonButton
                icon={<ExternalLink className="w-3.5 h-3.5" />}
                label="ONLYOFFICE 전환"
                onClick={onSwitchOnlyOffice}
              />
            )}
          </div>
        </RibbonSection>
      ) : (
        /* Non-BetterOffice engines (HWP / HTML / MD / PDF) fallback Home tab */
        <div className="flex items-stretch gap-2">
          <RibbonSection label="문서">
            <div className="flex items-center gap-1.5">
              <RibbonButton
                icon={<Save className="w-3.5 h-3.5" />}
                label={saving ? "저장 중..." : "저장"}
                primary
                disabled={!canSave}
                title={canSave ? "문서 저장 (Ctrl+S)" : "편집 권한이 없거나 준비 중"}
                onClick={onSave}
              />
              {onPrint && (
                <RibbonButton
                  icon={<Printer className="w-3.5 h-3.5" />}
                  label="인쇄·PDF"
                  disabled={loading}
                  title="인쇄 / PDF (Ctrl+P)"
                  onClick={onPrint}
                />
              )}
            </div>
          </RibbonSection>
          <RibbonSection label="편집">
            <div className="flex items-center gap-1.5">
              <RibbonButton
                icon={<Undo2 className="w-3.5 h-3.5" />}
                label="실행 취소"
                disabled={!canUndo}
                onClick={() => void run("실행 취소", "undo")}
              />
              <RibbonButton
                icon={<Redo2 className="w-3.5 h-3.5" />}
                label="다시 실행"
                disabled={!canRedo}
                onClick={() => void run("다시 실행", "redo")}
              />
            </div>
          </RibbonSection>
          {onApplyFields && (
            <RibbonSection label="자동화">
              <RibbonButton
                icon={<Sparkles className="w-3.5 h-3.5" />}
                label="누름틀 자동 입력"
                disabled={!canEdit || loading}
                onClick={onApplyFields}
              />
            </RibbonSection>
          )}
          {extraControls && (
            <RibbonSection label="도구">
              <div className="flex items-center gap-1.5">{extraControls}</div>
            </RibbonSection>
          )}
        </div>
      )}
    </div>
  );

  const statusIndicator =
    failure && statusTone !== "error" ? (
      <span role="alert" className="text-[11px] text-amber-200 font-medium">
        {failure}
      </span>
    ) : (
      <div role={statusTone==="error"?"alert":"status"} aria-atomic="true" data-office-status={statusTone} className="text-[11px] text-white/85 flex items-center gap-1.5 min-w-0">
        {statusTone === "working" ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-200 shrink-0" />
        ) : statusTone === "error" ? (
          <ShieldAlert className="w-3.5 h-3.5 text-rose-300 shrink-0" />
        ) : (
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
        )}
        <span className={`truncate max-w-[200px] ${statusTone === "error" ? "text-rose-200 font-medium" : ""}`}>
          {statusMessage}
        </span>
      </div>
    );

  return (
    <div ref={ribbonRoot} className="border-b border-slate-200 select-none shrink-0">
      {versions?.snapshot && <VersionComparison port={versions} snapshot={versions.snapshot} />}
      {showRecovery && recovery && <DraftRecovery key={recovery.scope} port={recovery} close={() => setShowRecovery(false)} />}
      {showProperties && properties && <DocumentProperties port={properties} canEdit={canEdit} close={() => setShowProperties(false)} />}
      {/* 1단: 하나복 네이비(#1b3c73) MS Office 스타일 탭 스트립 + 빠른 실행(저장/실행취소/다시실행) + 명령 검색 */}
      <div data-ribbon-header className="bg-[#1b3c73] text-white px-2.5 pt-1 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {/* 빠른 실행 도구 모음 (Quick Access) */}
          <div className="flex items-center gap-0.5 pb-1 pr-1.5 border-r border-white/20">
            <button
              type="button"
              disabled={!canSave}
              onClick={onSave}
              title="저장 (Ctrl+S)"
              aria-label="빠른 저장"
              className="p-1 rounded hover:bg-white/15 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            >
              <Save className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={!canUndo}
              onClick={() => void run("실행 취소", "undo")}
              title="실행 취소 (Ctrl+Z)"
              aria-label="빠른 실행 취소"
              className="p-1 rounded hover:bg-white/15 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={!canRedo}
              onClick={() => void run("다시 실행", "redo")}
              title="다시 실행 (Ctrl+Y)"
              aria-label="빠른 다시 실행"
              className="p-1 rounded hover:bg-white/15 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 문서 배지 및 제목 */}
          <div className="flex items-center gap-1.5 pb-1 pr-1">
            <span className={`px-1.5 py-0.5 rounded-[3px] text-white text-[10px] font-bold tracking-wide shrink-0 ${badgeColorClass}`}>
              {docTypeBadge}
            </span>
            <h2 className="font-semibold text-white text-xs truncate max-w-[160px]" title={title}>
              {title}
            </h2>
            <span className="text-[10px] text-white/60 shrink-0">v{version}</span>
          </div>

          {/* MS Office 스타일 리본 탭 */}
          <div role="group" aria-label="리본 탭" className="flex flex-wrap items-center gap-0.5"
            onKeyDown={event=>{
              if(event.nativeEvent.isComposing || event.ctrlKey || event.altKey || event.metaKey) return;
              const keys=["ArrowLeft","ArrowRight","Home","End"];
              if(!keys.includes(event.key)) return;
              event.preventDefault();
              event.stopPropagation();
              const buttons=Array.from(event.currentTarget.querySelectorAll("button"));
              const index=buttons.indexOf(event.target as HTMLButtonElement);
              const next=event.key==="Home"?0:event.key==="End"?buttons.length-1:
                (index+(event.key==="ArrowRight"?1:-1)+buttons.length)%buttons.length;
              buttons[next]?.focus();
            }}>
            {tabs.map((t) => {
              const active = !term && activeTab === t.key && ribbonExpanded;
              return (
                <button
                  key={t.key}
                  aria-pressed={active}
                  tabIndex={t.key===activeTab || (!tabs.some(tab=>tab.key===activeTab) && t.key==="home") ? 0 : -1}
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => selectTab(t.key)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-t-[4px] transition-colors cursor-pointer ${
                    active
                      ? "bg-[#f8fafc] text-[#1b3c73] relative z-10"
                      : t.isFile
                      ? "bg-[#142d57] text-white/95 hover:bg-[#102447]"
                      : "bg-transparent text-white/85 hover:text-white hover:bg-white/10"
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap min-w-0 items-center gap-2 pb-1">
          {engineKey && (
            <div className="relative flex items-center">
              <Search className="w-3 h-3 text-white/70 absolute left-2 pointer-events-none" />
              <input
                type="search"
                aria-label="편집 명령 검색"
                placeholder="어떤 작업을 원하시나요?"
                value={query}
                onChange={(event) => {
                  latestRequest.current++;
                  setQuery(event.target.value);
                  setFailure("");
                  if (event.target.value) setRibbonExpanded(true);
                }}
                onKeyDown={(event) => {
                  if (composing(event.nativeEvent)) return;
                  if (event.key==="Escape") {
                    event.preventDefault();
                    latestRequest.current++;
                    setQuery("");
                    setFailure("");
                  } else if(event.key==="Enter" && searchResults.length===1 && !event.repeat) {
                    event.preventDefault();
                    const [label,id,args]=searchResults[0];
                    void run(label,id,args);
                  }
                }}
                className="w-40 rounded-[3px] border border-white/25 bg-white/10 text-white placeholder:text-white/65 pl-6 pr-2 py-0.5 text-xs focus:bg-white focus:text-slate-900 focus:placeholder:text-slate-400 focus:outline-none transition-colors"
              />
            </div>
          )}

          {statusIndicator}

          <button
            type="button"
            onClick={() => setRibbonExpanded((v) => !v)}
            className="p-1 rounded hover:bg-white/15 text-white/80 hover:text-white cursor-pointer"
            title={ribbonExpanded ? "리본 접기" : "리본 펼치기"}
            aria-label={ribbonExpanded ? "리본 접기" : "리본 펼치기"}
          >
            {ribbonExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {!compact && (
            <button
              disabled={saving}
              onClick={() => {
                if (!unsaved || window.confirm("저장하지 않은 변경 사항을 버리고 문서를 닫을까요?")) onClose();
              }}
              className="p-1 rounded text-white/80 hover:bg-white/15 hover:text-white cursor-pointer"
              aria-label="문서 닫기"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 2단: 펼쳐진 MS Office 2단 그룹형 리본 패널 */}
      {(ribbonExpanded || Boolean(term)) && ribbonPanel}

      <div className="sr-only">{engineLabel}</div>
    </div>
  );
}

/**
 * MS Office 스타일 하단 중앙 그룹명 라벨 + 세로 구분선 섹션.
 */
function RibbonSection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="inline-flex flex-col justify-between pr-2.5 border-r border-slate-200/90 last:border-r-0 last:pr-0 shrink-0">
      <div className="flex-1 flex items-center">{children}</div>
      <div className="text-[10px] font-medium text-slate-500 text-center mt-1 leading-none tracking-tight">
        {label}
      </div>
    </div>
  );
}

export function OfficeStatusBar({
  sync,
  engineLabel,
  version,
  canEdit,
  storageLabel = "로컬 저장소",
  extraText,
  onZoom,
}: {
  sync?: CollaborationStatusProps;
  engineLabel: string;
  version: number;
  canEdit: boolean;
  storageLabel?: string;
  extraText?: string;
  onZoom?: (scale: number) => void;
}) {
  return (
    <div className="px-3 py-1 bg-[#f3f5f8] border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 shrink-0">
      <div className="flex items-center gap-3">
        <span className="font-semibold text-[#1b3c73]">{engineLabel}</span>
        <span>버전 v{version}</span>
        <span className={canEdit ? "text-slate-700" : "text-amber-700 font-medium"}>
          {canEdit ? "편집 모드" : "읽기 전용"}
        </span>
      </div>
      <div className="flex items-center gap-3">
        {extraText && <span>{extraText}</span>}
        {onZoom && (
          <div className="inline-flex items-center gap-0.5 rounded border border-slate-200 bg-white px-1 py-0.5">
            {[0.75, 1, 1.25, 1.5].map((scale) => (
              <button
                key={scale}
                type="button"
                onClick={() => onZoom(scale)}
                className="px-1.5 py-0.5 rounded hover:bg-[#f0f4fa] hover:text-[#1b3c73] text-[10px] font-medium cursor-pointer"
                title={`화면 배율 ${Math.round(scale * 100)}%`}
              >
                {Math.round(scale * 100)}%
              </button>
            ))}
          </div>
        )}
        <span className="text-emerald-700 font-medium">{storageLabel}</span>
      </div>
      {sync && <CollaborationStatus key={sync.documentId + ":" + sync.version} {...sync} />}
    </div>
  );
}

function RibbonButton({
  icon,
  label,
  primary = false,
  danger = false,
  disabled = false,
  title,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  primary?: boolean;
  danger?: boolean;
  disabled?: boolean;
  title?: string;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled || !onClick}
      title={title}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={`px-2.5 py-1 rounded-[4px] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
        primary
          ? "bg-[#1b3c73] hover:bg-[#142d57] text-white disabled:opacity-40"
          : danger
          ? "border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 disabled:opacity-40"
          : "border border-slate-200 bg-white hover:bg-[#f0f4fa] hover:border-[#1b3c73]/40 hover:text-[#1b3c73] text-slate-700 disabled:opacity-40"
      } ${disabled || !onClick ? "cursor-not-allowed" : "cursor-pointer"}`}
    >
      {icon}
      {label}
    </button>
  );
}
