import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import {
  FileCode2,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  LayoutTemplate,
  Pencil,
  Plus,
  Presentation,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  OfficeStorage,
  type OfficeTemplatesPort,
  type OfficeWorkspacePort,
} from "../adapters/office/storage";
import type { HostContext } from "../contracts/ports";
import type {
  DepartmentMembershipInfo,
  DocumentSubmissionItem,
  OfficeDocType,
  OfficeDocumentItem,
} from "../types/office";
import { TemplatesWorkspace } from "./TemplatesWorkspace";

const HwpEditorPanel = lazy(() => import("./HwpEditorPanel"));
const DocxEditorPanel = lazy(() => import("./DocxEditorPanel"));
const SpreadsheetPanel = lazy(() => import("./SpreadsheetPanel"));
const PptxEditorPanel = lazy(() => import("./PptxEditorPanel"));
const PdfPreviewPanel = lazy(() => import("./PdfPreviewPanel"));
const HtmlMarkdownEditorPanel = lazy(() => import("./HtmlMarkdownEditorPanel"));
const OnlyOfficePanel = lazy(() => import("./OnlyOfficePanel"));

export interface HanabokOfficeWorkspaceProps {
  api: OfficeWorkspacePort;
  templatesApi?: OfficeTemplatesPort;
  host?: HostContext;
  departments?: DepartmentMembershipInfo[];
  initialDocId?: number | null;
  fullScreen?: boolean;
  onSubmitApproval?: (doc: OfficeDocumentItem) => void;
  onSubmitTemplateApproval?: (submission: DocumentSubmissionItem) => void;
  getApprovalUrl?: (approvalId: number) => string;
}

interface OpenTab {
  doc: OfficeDocumentItem;
  canEdit: boolean;
  content: string;
  useOnlyOffice?: boolean;
}

type FilterKey = "all" | "HWP,HWPX" | "DOCX" | "XLSX" | "PPTX" | "PDF" | "HTML,MD,TXT";

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "전체" },
  { key: "DOCX", label: "워드 (DOCX)" },
  { key: "XLSX", label: "엑셀 (XLSX)" },
  { key: "PPTX", label: "PPT (PPTX)" },
  { key: "HWP,HWPX", label: "한글 (HWP/HWPX)" },
  { key: "PDF", label: "PDF" },
  { key: "HTML,MD,TXT", label: "HTML/MD" },
];

function badgeClass(docType: OfficeDocType): string {
  switch (docType) {
    case "DOCX":
      return "bg-blue-100 text-blue-800";
    case "XLSX":
      return "bg-emerald-100 text-emerald-800";
    case "PPTX":
      return "bg-amber-100 text-amber-800";
    case "PDF":
      return "bg-rose-100 text-rose-800";
    case "HWP":
    case "HWPX":
      return "bg-indigo-100 text-indigo-800";
    default:
      return "bg-slate-100 text-slate-700";
  }
}

export function HanabokOfficeWorkspace({
  api,
  templatesApi,
  host,
  departments = [],
  initialDocId = null,
  fullScreen = false,
  onSubmitApproval,
  onSubmitTemplateApproval,
  getApprovalUrl,
}: HanabokOfficeWorkspaceProps) {
  const [section, setSection] = useState<"documents" | "templates">("documents");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [documents, setDocuments] = useState<OfficeDocumentItem[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState("");

  const [openTabs, setOpenTabs] = useState<OpenTab[]>([]);
  const [activeTabId, setActiveTabId] = useState<number | null>(null);
  const [textSaveMessage, setTextSaveMessage] = useState("");

  // 새 문서 생성 모달
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDocType, setNewDocType] = useState<OfficeDocType>("DOCX");
  const [newVisibility, setNewVisibility] = useState<"PRIVATE" | "DEPARTMENT" | "OFFICIAL">("PRIVATE");
  const [newContent, setNewContent] = useState("");

  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState("");

  const openedDoc = openTabs.find((t) => t.doc.id === activeTabId) || null;

  const refreshDocuments = useCallback(async () => {
    setLoadingList(true);
    setListError("");
    try {
      const res = await api.listDocuments({
        doc_type: filter === "all" ? undefined : filter,
        q: searchQuery.trim() || undefined,
      });
      setDocuments(res.documents);
    } catch (err) {
      setListError(err instanceof Error ? err.message : "문서 목록을 불러오지 못했습니다.");
    } finally {
      setLoadingList(false);
    }
  }, [api, filter, searchQuery]);

  // API 인스턴스(역할 전환/초기화)가 바뀌면 탭 상태를 비우고 목록 갱신
  useEffect(() => {
    setOpenTabs([]);
    setActiveTabId(null);
    setTextSaveMessage("");
    void refreshDocuments();
  }, [api]);

  useEffect(() => {
    void refreshDocuments();
  }, [refreshDocuments]);

  const updateTab = useCallback((docId: number, updater: (tab: OpenTab) => OpenTab) => {
    setOpenTabs((prev) => prev.map((t) => (t.doc.id === docId ? updater(t) : t)));
  }, []);

  const handleCloseTab = useCallback(
    (docId: number) => {
      setOpenTabs((prev) => {
        const next = prev.filter((t) => t.doc.id !== docId);
        if (activeTabId === docId) {
          setActiveTabId(next.length > 0 ? next[next.length - 1].doc.id : null);
        }
        return next;
      });
    },
    [activeTabId],
  );

  const handleOpenDoc = useCallback(
    async (docId: number) => {
      setSection("documents");
      setTextSaveMessage("");
      if (openTabs.some((t) => t.doc.id === docId)) {
        setActiveTabId(docId);
        return;
      }
      try {
        const detail = await api.getDocument(docId);
        const nextTab: OpenTab = {
          doc: detail.document,
          canEdit: detail.can_edit,
          content: detail.text_content ?? "",
        };
        setOpenTabs((prev) => (prev.some((t) => t.doc.id === docId) ? prev : [...prev, nextTab]));
        setActiveTabId(docId);
      } catch (err) {
        setListError(err instanceof Error ? err.message : "문서를 열지 못했습니다.");
      }
    },
    [api, openTabs],
  );

  useEffect(() => {
    if (initialDocId) {
      void handleOpenDoc(initialDocId);
    }
  }, [initialDocId]);

  const openCreateModal = (docType?: OfficeDocType) => {
    if (docType && ["HWPX", "DOCX", "XLSX", "PPTX", "HTML", "MD", "TXT"].includes(docType)) {
      setNewDocType(docType);
    } else if (docType === "HWP") {
      setNewDocType("HWPX");
    }
    setCreateOpen(true);
  };

  const handleCreateDoc = async () => {
    if (!newTitle.trim()) return;
    try {
      const deptId =
        newVisibility === "DEPARTMENT" && departments[0] ? departments[0].department_id : null;
      const res = await api.createDocument({
        title: newTitle.trim(),
        doc_type: newDocType,
        visibility: newVisibility,
        department_id: deptId,
        content: newContent,
      });
      setCreateOpen(false);
      setNewTitle("");
      setNewContent("");
      await refreshDocuments();
      await handleOpenDoc(res.document.id);
    } catch (err) {
      setListError(err instanceof Error ? err.message : "문서 생성에 실패했습니다.");
    }
  };

  const handleUploadFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadError("");
    try {
      const res = await api.uploadDocument({ file, visibility: "PRIVATE" });
      await refreshDocuments();
      await handleOpenDoc(res.document.id);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "파일 열기/업로드에 실패했습니다.");
    }
  };

  const handleSaveTextDoc = async () => {
    if (!openedDoc) return;
    setTextSaveMessage("저장 중...");
    try {
      const res = await api.updateDocument(openedDoc.doc.id, {
        content: openedDoc.content,
        expected_etag: openedDoc.doc.remote_etag,
        note: "웹 편집 저장",
      });
      updateTab(openedDoc.doc.id, (t) => ({ ...t, doc: res.document }));
      setTextSaveMessage(`저장 완료 (v${res.document.version})`);
      await refreshDocuments();
    } catch (err) {
      setTextSaveMessage(err instanceof Error ? err.message : "저장 실패");
    }
  };

  const handleRenameDoc = async (doc: OfficeDocumentItem) => {
    const nextTitle = window.prompt("새 문서 제목을 입력하세요:", doc.title);
    if (nextTitle === null) return;
    const trimmed = nextTitle.trim();
    if (!trimmed || trimmed === doc.title) return;
    try {
      const res = await api.updateDocument(doc.id, { title: trimmed });
      updateTab(doc.id, (t) => ({ ...t, doc: res.document }));
      await refreshDocuments();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "문서 이름 변경에 실패했습니다.");
    }
  };

  const handleDeleteDoc = async (doc: OfficeDocumentItem) => {
    const ok = window.confirm(`"${doc.title}" 문서를 삭제하시겠습니까?`);
    if (!ok) return;
    try {
      await api.deleteDocument(doc.id);
      handleCloseTab(doc.id);
      await refreshDocuments();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "문서 삭제에 실패했습니다.");
    }
  };

  const handleToggleStar = async (doc: OfficeDocumentItem) => {
    try {
      const res = await api.updateDocument(doc.id, { is_starred: !doc.is_starred });
      updateTab(doc.id, (t) => ({ ...t, doc: res.document }));
      await refreshDocuments();
    } catch (err) {
      setListError(err instanceof Error ? err.message : "즐겨찾기 변경에 실패했습니다.");
    }
  };

  const handleReloadLatest = async (docId: number) => {
    try {
      const detail = await api.getDocument(docId);
      updateTab(docId, (t) => ({
        ...t,
        doc: detail.document,
        canEdit: detail.can_edit,
        content: detail.text_content ?? t.content,
      }));
      await refreshDocuments();
    } catch (err) {
      setListError(err instanceof Error ? err.message : "최신 문서 재조회에 실패했습니다.");
    }
  };

  const fallbackClass = fullScreen
    ? "flex-1 min-h-0 w-full bg-white flex items-center justify-center text-sm text-slate-600"
    : "bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-600";

  return (
    <OfficeStorage.Provider value={api}>
      <div className="hanabok-office-root flex flex-col h-full min-h-0 bg-slate-50">
        {/* 상단 바 */}
        <div className="bg-white border-b border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <FileText className="w-5 h-5 text-indigo-600 shrink-0" />
              <span>하나복오피스</span>
              {host?.church?.name && (
                <span className="text-xs font-medium text-slate-500 hidden sm:inline">
                  · {host.church.name}
                </span>
              )}
            </div>

            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setSection("documents")}
                className={`px-3 py-1 rounded-md font-semibold transition-colors ${
                  section === "documents"
                    ? "bg-white text-indigo-700 shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                문서 편집기
              </button>
              {templatesApi && (
                <button
                  type="button"
                  onClick={() => setSection("templates")}
                  className={`px-3 py-1 rounded-md font-semibold inline-flex items-center gap-1 transition-colors ${
                    section === "templates"
                      ? "bg-white text-indigo-700 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <LayoutTemplate className="w-3.5 h-3.5" />
                  템플릿 · 바인딩
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={uploadInputRef}
              type="file"
              accept=".docx,.xlsx,.pptx,.hwp,.hwpx,.pdf,.html,.md,.txt"
              onChange={(e) => void handleUploadFile(e)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => uploadInputRef.current?.click()}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              로컬 파일 열기
            </button>
            <button
              type="button"
              onClick={() => openCreateModal("DOCX")}
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              새 문서
            </button>
          </div>
        </div>

        {/* 열린 문서 멀티 탭 바 */}
        {section === "documents" && openTabs.length > 0 && (
          <div className="bg-slate-100 border-b border-slate-200 px-3 pt-1.5 flex items-center gap-1 overflow-x-auto shrink-0">
            <button
              type="button"
              onClick={() => setActiveTabId(null)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-t-lg border border-b-0 inline-flex items-center gap-1.5 shrink-0 ${
                activeTabId === null
                  ? "bg-white border-slate-200 text-indigo-700"
                  : "bg-slate-200/70 border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              문서 목록
            </button>
            {openTabs.map((tab) => {
              const active = tab.doc.id === activeTabId;
              return (
                <div
                  key={tab.doc.id}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-t-lg border border-b-0 shrink-0 max-w-56 ${
                    active
                      ? "bg-white border-slate-200 text-slate-900 font-semibold"
                      : "bg-slate-200/60 border-transparent text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveTabId(tab.doc.id)}
                    className="inline-flex items-center gap-1.5 truncate"
                  >
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${badgeClass(tab.doc.doc_type)}`}>
                      {tab.doc.doc_type}
                    </span>
                    <span className="truncate">{tab.doc.title}</span>
                    <span className="text-[10px] text-slate-400">v{tab.doc.version}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleReloadLatest(tab.doc.id)}
                    title="최신 버전 다시 불러오기"
                    className="p-0.5 rounded hover:bg-slate-200 text-slate-400 hover:text-slate-700"
                  >
                    <RefreshCw className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCloseTab(tab.doc.id)}
                    aria-label={`${tab.doc.title} 탭 닫기`}
                    className="p-0.5 rounded hover:bg-slate-200 text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* 본문 영역 */}
        <div
          className={
            openedDoc && section === "documents"
              ? "flex-1 min-h-0 w-full overflow-hidden p-0 flex flex-col"
              : "flex-1 min-h-0 overflow-auto p-4"
          }
        >
          {section === "templates" && templatesApi ? (
            <TemplatesWorkspace
              templatesApi={templatesApi}
              departments={departments}
              onOpenOfficeDocument={handleOpenDoc}
              onSubmitApproval={onSubmitTemplateApproval}
              getApprovalUrl={getApprovalUrl}
            />
          ) : openedDoc ? (
            <div className="h-full min-h-0 flex flex-col">
              {(openedDoc.doc.doc_type === "HWP" || openedDoc.doc.doc_type === "HWPX") && (
                <Suspense
                  fallback={<div className={fallbackClass}>한글 웹 에디터(@rhwp/editor) 불러오는 중...</div>}
                >
                  <HwpEditorPanel
                    key={openedDoc.doc.id}
                    document={openedDoc.doc}
                    canEdit={openedDoc.canEdit}
                    fullScreen={fullScreen}
                    onUpdated={(updated) => {
                      updateTab(openedDoc.doc.id, (t) => ({ ...t, doc: updated }));
                      void refreshDocuments();
                    }}
                    onSubmitApproval={onSubmitApproval ? () => onSubmitApproval(openedDoc.doc) : undefined}
                    onCreateNew={() => openCreateModal(openedDoc.doc.doc_type)}
                    onRename={() => void handleRenameDoc(openedDoc.doc)}
                    onDelete={() => void handleDeleteDoc(openedDoc.doc)}
                    onClose={() => handleCloseTab(openedDoc.doc.id)}
                  />
                </Suspense>
              )}

              {openedDoc.useOnlyOffice && (
                <Suspense fallback={<div className={fallbackClass}>ONLYOFFICE 어댑터 불러오는 중...</div>}>
                  <OnlyOfficePanel
                    key={openedDoc.doc.id}
                    document={openedDoc.doc}
                    fullScreen={fullScreen}
                    onClose={() => handleCloseTab(openedDoc.doc.id)}
                  />
                </Suspense>
              )}

              {!openedDoc.useOnlyOffice && openedDoc.doc.doc_type === "DOCX" && (
                <Suspense
                  fallback={
                    <div className={fallbackClass}>워드(@betteroffice/docx-react) WASM 편집기 불러오는 중...</div>
                  }
                >
                  <DocxEditorPanel
                    key={openedDoc.doc.id}
                    document={openedDoc.doc}
                    canEdit={openedDoc.canEdit}
                    fullScreen={fullScreen}
                    onUpdated={(updated) => {
                      updateTab(openedDoc.doc.id, (t) => ({ ...t, doc: updated }));
                      void refreshDocuments();
                    }}
                    onSwitchOnlyOffice={() =>
                      updateTab(openedDoc.doc.id, (t) => ({ ...t, useOnlyOffice: true }))
                    }
                    onSubmitApproval={onSubmitApproval ? () => onSubmitApproval(openedDoc.doc) : undefined}
                    onCreateNew={() => openCreateModal("DOCX")}
                    onRename={() => void handleRenameDoc(openedDoc.doc)}
                    onDelete={() => void handleDeleteDoc(openedDoc.doc)}
                    onClose={() => handleCloseTab(openedDoc.doc.id)}
                  />
                </Suspense>
              )}

              {!openedDoc.useOnlyOffice && openedDoc.doc.doc_type === "XLSX" && (
                <Suspense
                  fallback={
                    <div className={fallbackClass}>엑셀(@betteroffice/xlsx-react) WASM 편집기 불러오는 중...</div>
                  }
                >
                  <SpreadsheetPanel
                    key={openedDoc.doc.id}
                    document={openedDoc.doc}
                    canEdit={openedDoc.canEdit}
                    fullScreen={fullScreen}
                    onUpdated={(updated) => {
                      updateTab(openedDoc.doc.id, (t) => ({ ...t, doc: updated }));
                      void refreshDocuments();
                    }}
                    onSubmitApproval={onSubmitApproval ? () => onSubmitApproval(openedDoc.doc) : undefined}
                    onCreateNew={() => openCreateModal("XLSX")}
                    onRename={() => void handleRenameDoc(openedDoc.doc)}
                    onDelete={() => void handleDeleteDoc(openedDoc.doc)}
                    onClose={() => handleCloseTab(openedDoc.doc.id)}
                  />
                </Suspense>
              )}

              {!openedDoc.useOnlyOffice && openedDoc.doc.doc_type === "PPTX" && (
                <Suspense
                  fallback={
                    <div className={fallbackClass}>파워포인트(@betteroffice/pptx-react) WASM 편집기 불러오는 중...</div>
                  }
                >
                  <PptxEditorPanel
                    key={openedDoc.doc.id}
                    document={openedDoc.doc}
                    canEdit={openedDoc.canEdit}
                    fullScreen={fullScreen}
                    onUpdated={(updated) => {
                      updateTab(openedDoc.doc.id, (t) => ({ ...t, doc: updated }));
                      void refreshDocuments();
                    }}
                    onSwitchOnlyOffice={() =>
                      updateTab(openedDoc.doc.id, (t) => ({ ...t, useOnlyOffice: true }))
                    }
                    onSubmitApproval={onSubmitApproval ? () => onSubmitApproval(openedDoc.doc) : undefined}
                    onCreateNew={() => openCreateModal("PPTX")}
                    onRename={() => void handleRenameDoc(openedDoc.doc)}
                    onDelete={() => void handleDeleteDoc(openedDoc.doc)}
                    onClose={() => handleCloseTab(openedDoc.doc.id)}
                  />
                </Suspense>
              )}

              {openedDoc.doc.doc_type === "PDF" && (
                <Suspense fallback={<div className={fallbackClass}>PDF 뷰어 불러오는 중...</div>}>
                  <PdfPreviewPanel
                    key={openedDoc.doc.id}
                    document={openedDoc.doc}
                    fullScreen={fullScreen}
                    onClose={() => handleCloseTab(openedDoc.doc.id)}
                  />
                </Suspense>
              )}

              {!openedDoc.useOnlyOffice &&
                ["HTML", "MD", "TXT"].includes(openedDoc.doc.doc_type) && (
                  <Suspense
                    fallback={<div className={fallbackClass}>HTML / Markdown 편집기 불러오는 중...</div>}
                  >
                    <HtmlMarkdownEditorPanel
                      key={openedDoc.doc.id}
                      document={openedDoc.doc}
                      content={openedDoc.content}
                      canEdit={openedDoc.canEdit}
                      fullScreen={fullScreen}
                      saveMessage={textSaveMessage}
                      onChange={(nextContent) =>
                        updateTab(openedDoc.doc.id, (t) => ({ ...t, content: nextContent }))
                      }
                      onSave={handleSaveTextDoc}
                      onSubmitApproval={onSubmitApproval ? () => onSubmitApproval(openedDoc.doc) : undefined}
                      onRename={() => void handleRenameDoc(openedDoc.doc)}
                      onDelete={() => void handleDeleteDoc(openedDoc.doc)}
                      onClose={() => handleCloseTab(openedDoc.doc.id)}
                    />
                  </Suspense>
                )}
            </div>
          ) : (
            <div className="max-w-6xl mx-auto space-y-4">
              {/* 빠른 생성 카드 */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <QuickCreateCard
                  icon={<FileCode2 className="w-5 h-5 text-blue-600" />}
                  title="새 워드 문서"
                  subtitle="BetterOffice DOCX WASM"
                  onClick={() => openCreateModal("DOCX")}
                />
                <QuickCreateCard
                  icon={<FileSpreadsheet className="w-5 h-5 text-emerald-600" />}
                  title="새 스프레드시트"
                  subtitle="BetterOffice XLSX WASM"
                  onClick={() => openCreateModal("XLSX")}
                />
                <QuickCreateCard
                  icon={<Presentation className="w-5 h-5 text-amber-600" />}
                  title="새 프레젠테이션"
                  subtitle="BetterOffice PPTX WASM"
                  onClick={() => openCreateModal("PPTX")}
                />
                <QuickCreateCard
                  icon={<FileText className="w-5 h-5 text-indigo-600" />}
                  title="새 한글 문서"
                  subtitle="@rhwp/editor HWPX WASM"
                  onClick={() => openCreateModal("HWPX")}
                />
              </div>

              {/* 검색 & 형식 필터 */}
              <section className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {FILTERS.map((f) => (
                      <button
                        key={f.key}
                        type="button"
                        onClick={() => setFilter(f.key)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          filter === f.key
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="문서 제목 검색..."
                      className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs focus:border-indigo-500"
                    />
                  </div>
                </div>

                {uploadError && (
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                    {uploadError}
                  </div>
                )}
                {listError && (
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                    {listError}
                  </div>
                )}

                {loadingList ? (
                  <div className="py-10 text-center text-sm text-slate-500">문서 목록을 불러오는 중...</div>
                ) : documents.length === 0 ? (
                  <div className="py-10 text-center text-sm text-slate-500">
                    표시할 문서가 없습니다. 새 문서를 만들거나 로컬 파일을 열어보세요.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 text-xs text-slate-500">
                          <th className="py-2 pr-3">문서</th>
                          <th className="py-2 px-3">형식</th>
                          <th className="py-2 px-3">버전</th>
                          <th className="py-2 px-3">크기</th>
                          <th className="py-2 px-3">작성자</th>
                          <th className="py-2 pl-3 text-right">작업</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {documents.map((doc) => (
                          <tr key={doc.id} className="hover:bg-slate-50">
                            <td className="py-2.5 pr-3">
                              <button
                                type="button"
                                onClick={() => void handleOpenDoc(doc.id)}
                                className="font-semibold text-slate-900 hover:text-indigo-700 text-left"
                              >
                                {doc.title}
                              </button>
                            </td>
                            <td className="py-2.5 px-3">
                              <span
                                className={`px-2 py-0.5 rounded text-[11px] font-bold ${badgeClass(doc.doc_type)}`}
                              >
                                {doc.doc_type}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-xs text-slate-600">v{doc.version}</td>
                            <td className="py-2.5 px-3 text-xs text-slate-500">
                              {doc.file_size > 0 ? `${(doc.file_size / 1024).toFixed(1)} KB` : "-"}
                            </td>
                            <td className="py-2.5 px-3 text-xs text-slate-600">
                              {doc.created_by.display_name}
                            </td>
                            <td className="py-2.5 pl-3 text-right whitespace-nowrap space-x-1">
                              <button
                                type="button"
                                onClick={() => void handleToggleStar(doc)}
                                aria-label="즐겨찾기"
                                className={`p-1.5 rounded hover:bg-slate-100 ${
                                  doc.is_starred ? "text-amber-500" : "text-slate-400"
                                }`}
                              >
                                <Star className="w-3.5 h-3.5" fill={doc.is_starred ? "currentColor" : "none"} />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleOpenDoc(doc.id)}
                                className="px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold"
                              >
                                열기
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleRenameDoc(doc)}
                                aria-label="이름 변경"
                                className="p-1.5 rounded text-slate-500 hover:bg-slate-100"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteDoc(doc)}
                                aria-label="삭제"
                                className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}
        </div>

        {/* 새 문서 생성 모달 */}
        {createOpen && (
          <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">새 문서 만들기</h2>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="p-1 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">문서 제목</label>
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="예: 2026년 청년부 수련회 계획서"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">문서 형식</label>
                    <select
                      value={newDocType}
                      onChange={(e) => setNewDocType(e.target.value as OfficeDocType)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    >
                      <option value="DOCX">워드 (.docx)</option>
                      <option value="XLSX">엑셀 (.xlsx)</option>
                      <option value="PPTX">파워포인트 (.pptx)</option>
                      <option value="HWPX">한글 (.hwpx)</option>
                      <option value="MD">Markdown (.md)</option>
                      <option value="HTML">전자주보 / 홈페이지 HTML (.html)</option>
                      <option value="TXT">텍스트 (.txt)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">공개 범위</label>
                    <select
                      value={newVisibility}
                      onChange={(e) =>
                        setNewVisibility(e.target.value as "PRIVATE" | "DEPARTMENT" | "OFFICIAL")
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    >
                      <option value="PRIVATE">개인 문서</option>
                      <option value="DEPARTMENT" disabled={!departments.length}>
                        부서 문서
                      </option>
                      <option value="OFFICIAL">공식 문서</option>
                    </select>
                  </div>
                </div>
                {(newDocType === "MD" || newDocType === "TXT" || newDocType === "HTML") && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">초기 내용</label>
                    <textarea
                      rows={4}
                      value={newContent}
                      onChange={(e) => setNewContent(e.target.value)}
                      placeholder="문서 초안을 입력하세요..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                    />
                  </div>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={() => void handleCreateDoc()}
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
                >
                  생성
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </OfficeStorage.Provider>
  );
}

function QuickCreateCard({
  icon,
  title,
  subtitle,
  onClick,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="p-3.5 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 hover:shadow-xs text-left flex items-center gap-3 transition-all"
    >
      <div className="p-2 rounded-lg bg-slate-50 border border-slate-100 shrink-0">{icon}</div>
      <div className="min-w-0">
        <div className="font-bold text-sm text-slate-900 truncate">{title}</div>
        <div className="text-[11px] text-slate-500 truncate">{subtitle}</div>
      </div>
    </button>
  );
}
