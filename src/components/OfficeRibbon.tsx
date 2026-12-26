import { useEffect, useReducer, useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  FileCheck2,
  FilePlus2,
  Loader2,
  Pencil,
  Printer,
  Redo2,
  Save,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import { officeCommands, type CommandGroup, type RibbonAction } from "../adapters/office/ribbonCommands";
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
}

type RibbonTab = "home" | "file" | "review" | CommandGroup;

const HOME_QUICK_IDS = new Set([
  "bold",
  "italic",
  "underline",
  "strikethrough",
  "alignment",
  "horizontalAlignment",
  "bulletList",
  "numberedList",
  "merge",
  "insertSlide",
]);

/**
 * 하나복오피스 MS Office 스타일 통합 리본 메뉴.
 * - 상단 탭 바(빠른 실행 + 탭 전환 + 명령 검색 + 상태 표시)와 접이식 명령 리본 패널의 2단 구조.
 * - 중복 탭을 제거하고 하나복 네이비(#1b3c73) 브랜드 시스템을 일관되게 적용한다.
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
}: OfficeRibbonProps) {
  const [activeTab, setActiveTab] = useState<RibbonTab>("home");
  const [ribbonExpanded, setRibbonExpanded] = useState(true);
  const [query, setQuery] = useState("");
  const [failure, setFailure] = useState("");
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  useEffect(() => commandAdapter?.subscribe(refresh), [commandAdapter]);

  const engine = commandAdapter?.getCapabilities().engine;
  const groups = engine && engine !== "rhwp" ? officeCommands[engine] : null;
  const tabs: { key: RibbonTab; label: string }[] = [
    { key: "home", label: "홈" },
    ...(Object.keys(groups ?? {}) as CommandGroup[]).map((key) => ({ key, label: key })),
    // BetterOffice 엔진은 자체 검토/보기 탭이 있으므로 중복되는 '검토·서식' 탭을 숨긴다.
    ...(!groups && (onVerify || onPrint) ? [{ key: "review" as const, label: "검토·서식" }] : []),
    { key: "file", label: onSubmitApproval ? "파일·결재" : "파일" },
  ];

  const busy = loading || saving;
  const canUndo = canEdit && !busy && commandAdapter?.canExecute("undo");
  const canRedo = canEdit && !busy && commandAdapter?.canExecute("redo");
  const canSave = Boolean(canEdit && onSave && !busy);
  const term = groups ? query.trim().toLowerCase() : "";

  const actions: RibbonAction[] = groups
    ? term
      ? (Object.values(groups).flat() as RibbonAction[]).filter(
          ([label, id]) => label.toLowerCase().includes(term) || id.toLowerCase().includes(term),
        )
      : activeTab in groups
      ? groups[activeTab as CommandGroup]
      : []
    : [];

  const homeQuickActions: RibbonAction[] = groups
    ? (groups["서식"] as RibbonAction[]).filter(([, id]) => HOME_QUICK_IDS.has(id)).slice(0, 8)
    : [];

  const run = async (label: string, id: string, args: unknown = null) => {
    setFailure("");
    if (!(await commandAdapter?.execute(id, args))) {
      setFailure(`${label} 명령을 실행할 수 없습니다.`);
    }
  };

  const selectTab = (tab: RibbonTab) => {
    setQuery("");
    setFailure("");
    setActiveTab(tab);
    setRibbonExpanded(true);
  };

  const renderCommandPills = (list: RibbonAction[]) => (
    <div className="flex flex-wrap items-center gap-1">
      {list.map(([label, id, args, viewOnly]) => {
        const state = commandAdapter?.getCommandState(id, args);
        return (
          <button
            key={label}
            type="button"
            disabled={busy || !state?.enabled || (!canEdit && !viewOnly)}
            aria-pressed={state?.active}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => void run(label, id, args)}
            className="shrink-0 text-xs font-medium rounded-[4px] px-2.5 py-1 text-slate-700 bg-white border border-slate-200/80 hover:border-[#1b3c73]/40 hover:bg-[#f0f4fa] hover:text-[#1b3c73] aria-pressed:bg-[#e5edf9] aria-pressed:border-[#1b3c73] aria-pressed:text-[#1b3c73] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {label}
          </button>
        );
      })}
      {!list.length && <span className="text-xs text-slate-500">일치하는 명령이 없습니다.</span>}
    </div>
  );

  const ribbonPanel = (
    <div className="px-3 py-1.5 bg-white border-t border-slate-200/80 flex flex-wrap items-center gap-2 min-h-[40px]">
      {(term || (groups && activeTab in groups)) && renderCommandPills(actions)}

      {!term && activeTab === "home" && (
        <div className="flex flex-wrap items-center gap-2 w-full">
          <RibbonGroup label="문서">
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
          </RibbonGroup>

          <RibbonGroup label="편집">
            <RibbonButton
              icon={<Undo2 className="w-3.5 h-3.5" />}
              label="실행 취소"
              disabled={!canUndo}
              title={canUndo ? "실행 취소 (Ctrl+Z)" : "현재 엔진에서 미지원 또는 취소할 작업 없음"}
              onClick={() => void run("실행 취소", "undo")}
            />
            <RibbonButton
              icon={<Redo2 className="w-3.5 h-3.5" />}
              label="다시 실행"
              disabled={!canRedo}
              title={canRedo ? "다시 실행 (Ctrl+Y)" : "현재 엔진에서 미지원 또는 다시 실행할 작업 없음"}
              onClick={() => void run("다시 실행", "redo")}
            />
          </RibbonGroup>

          {homeQuickActions.length > 0 && (
            <RibbonGroup label="빠른 서식">{renderCommandPills(homeQuickActions)}</RibbonGroup>
          )}

          {onApplyFields && (
            <RibbonGroup label="자동화">
              <RibbonButton
                icon={<Sparkles className="w-3.5 h-3.5" />}
                label="누름틀 자동 입력"
                disabled={!canEdit || loading}
                onClick={onApplyFields}
              />
            </RibbonGroup>
          )}

          {extraControls && <RibbonGroup label="도구">{extraControls}</RibbonGroup>}
        </div>
      )}

      {!term && activeTab === "review" && (
        <div className="flex flex-wrap items-center gap-2">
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
          {!groups && onSwitchOnlyOffice && (
            <RibbonButton
              icon={<ExternalLink className="w-3.5 h-3.5" />}
              label="ONLYOFFICE 전환"
              onClick={onSwitchOnlyOffice}
            />
          )}
        </div>
      )}

      {!term && activeTab === "file" && (
        <div className="flex flex-wrap items-center gap-1.5">
          {groups && onSwitchOnlyOffice && (
            <RibbonButton icon={<ExternalLink size={14} />} label="ONLYOFFICE 전환" onClick={onSwitchOnlyOffice} />
          )}
          {onCreateNew && (
            <RibbonButton icon={<FilePlus2 className="w-3.5 h-3.5" />} label="새 파일" onClick={onCreateNew} />
          )}
          <RibbonButton
            icon={<Save className="w-3.5 h-3.5" />}
            label="저장"
            primary
            disabled={!canSave}
            onClick={onSave}
          />
          {onRename && (
            <RibbonButton
              icon={<Pencil className="w-3.5 h-3.5" />}
              label="이름 변경"
              disabled={!canEdit || loading}
              onClick={onRename}
            />
          )}
          {onCopy && canEdit && (
            <RibbonButton icon={<Download size={14} />} label="현재 편집본 다운로드" disabled={busy} onClick={onCopy} />
          )}
          {onDownload && (
            <RibbonButton icon={<Download size={14} />} label="원본 다운로드" disabled={saving} onClick={onDownload} />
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
          {onSubmitApproval && (
            <RibbonButton
              icon={<Send className="w-3.5 h-3.5" />}
              label="전자결재 상신"
              disabled={!canEdit || loading}
              onClick={onSubmitApproval}
            />
          )}
          {onDelete && (
            <>
              <div className="w-px h-5 bg-slate-200 mx-0.5" />
              <RibbonButton
                icon={<Trash2 className="w-3.5 h-3.5" />}
                label="문서 삭제"
                danger
                disabled={!canEdit || loading}
                onClick={onDelete}
              />
            </>
          )}
        </div>
      )}
    </div>
  );

  const statusIndicator =
    failure && statusTone !== "error" ? (
      <span role="alert" className="text-xs text-rose-700 font-medium">
        {failure}
      </span>
    ) : (
      <div className="text-xs text-slate-500 flex items-center gap-1.5 min-w-0">
        {statusTone === "working" ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1b3c73] shrink-0" />
        ) : statusTone === "error" ? (
          <ShieldAlert className="w-3.5 h-3.5 text-rose-600 shrink-0" />
        ) : (
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        )}
        <span className={`truncate max-w-[220px] ${statusTone === "error" ? "text-rose-700 font-medium" : ""}`}>
          {statusMessage}
        </span>
      </div>
    );

  return (
    <div className="bg-[#f3f5f8] border-b border-slate-200 select-none shrink-0">
      {/* 1단: MS Office 스타일 탭 스트립 + 빠른 검색 + 상태 */}
      <div className="px-3 pt-1 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5 pb-1">
            <span className={`px-2 py-0.5 rounded-[3px] text-white text-[10px] font-bold tracking-wide shrink-0 ${badgeColorClass}`}>
              {docTypeBadge}
            </span>
            <h2 className="font-bold text-slate-800 text-xs truncate max-w-[200px]" title={title}>
              {title}
            </h2>
            <span className="text-[11px] text-slate-400 shrink-0">v{version}</span>
          </div>

          <div className="flex flex-wrap items-center gap-0.5 ml-1">
            {tabs.map((t) => {
              const active = !term && activeTab === t.key && ribbonExpanded;
              return (
                <button
                  key={t.key}
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => selectTab(t.key)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-t-[4px] border-t border-x transition-colors cursor-pointer ${
                    active
                      ? "bg-white text-[#1b3c73] border-slate-200 -mb-px relative z-10"
                      : "bg-transparent border-transparent text-slate-600 hover:text-[#1b3c73] hover:bg-slate-200/50"
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2 pb-1">
          {groups && (
            <div className="relative flex items-center">
              <Search className="w-3 h-3 text-slate-400 absolute left-2 pointer-events-none" />
              <input
                type="search"
                aria-label="편집 명령 검색"
                placeholder="명령 검색"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setFailure("");
                  if (event.target.value) setRibbonExpanded(true);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setQuery("");
                }}
                className="w-32 rounded-[4px] border border-slate-200 bg-white pl-6 pr-2 py-1 text-xs focus:border-[#1b3c73] focus:outline-none"
              />
            </div>
          )}

          {statusIndicator}

          <button
            type="button"
            onClick={() => setRibbonExpanded((v) => !v)}
            className="p-1 rounded hover:bg-slate-200/70 text-slate-500 hover:text-slate-800 cursor-pointer"
            title={ribbonExpanded ? "리본 접기" : "리본 펼치기"}
            aria-label={ribbonExpanded ? "리본 접기" : "리본 펼치기"}
          >
            {ribbonExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>

          {!compact && (
            <button
              onClick={onClose}
              className="p-1 rounded text-slate-500 hover:bg-slate-200 cursor-pointer"
              aria-label="문서 닫기"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 2단: 펼쳐진 MS Office 그룹형 리본 패널 */}
      {(ribbonExpanded || Boolean(term)) && ribbonPanel}

      <div className="sr-only">{engineLabel}</div>
    </div>
  );
}

function RibbonGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="inline-flex items-center gap-1.5 pr-2.5 border-r border-slate-200 last:border-r-0 last:pr-0">
      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-tight hidden xl:inline mr-0.5">
        {label}
      </span>
      {children}
    </div>
  );
}

export function OfficeStatusBar({
  engineLabel,
  version,
  canEdit,
  storageLabel = "로컬 저장소",
  extraText,
  onZoom,
}: {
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
