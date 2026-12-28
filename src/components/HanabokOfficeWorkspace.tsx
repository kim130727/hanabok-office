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
  Clock,
  Copy,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  History,
  LayoutTemplate,
  Pencil,
  Plus,
  Presentation,
  RefreshCw,
  RotateCcw,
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
import {
  DOCX_PRESETS,
  buildDocxPresetBytes,
  type DocxPresetKey,
} from "../adapters/office/docxPresets";
import {
  PPTX_PRESETS,
  buildPptxPresetBytes,
  type PptxPresetKey,
} from "../adapters/office/pptxPresets";
import {
  decodeBase64ToBytes,
  deleteRevisionSnapshots,
  encodeBytesToBase64,
  listRevisionSnapshots,
  loadDocFolderMap,
  loadFolders,
  loadTrashMap,
  saveDocFolderMap,
  saveFolders,
  saveRevisionSnapshot,
  saveTrashMap,
  type LocalRevisionSnapshot,
  type TrashedDocMeta,
} from "../adapters/office/localWorkspaceMeta";
import {
  VersionHistoryDrawer,
  type MergedRevisionEntry,
} from "./VersionHistoryDrawer";
import type { HostContext } from "../contracts/ports";
import type {
  DepartmentMembershipInfo,
  DocumentSubmissionItem,
  OfficeDocType,
  OfficeDocumentItem,
} from "../types/office";
import { TemplatesWorkspace } from "./TemplatesWorkspace";
import { WorkspaceChromeContext } from "./OfficeRibbon";
import hanabokLogoMark from "../assets/hanabok-logo-mark.png";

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
  const [libraryView, setLibraryView] = useState<"all" | "recent" | "starred" | "trash">("all");
  const [folders, setFolders] = useState<string[]>(() => loadFolders());
  const [selectedFolder, setSelectedFolder] = useState<string>("__ALL__");
  const [docFolderMap, setDocFolderMap] = useState<Record<string, string>>(() => loadDocFolderMap());
  const [trashMap, setTrashMap] = useState<Record<string, TrashedDocMeta>>(() => loadTrashMap());

  // CORE-03: 버전 히스토리 드로어 상태
  const [historyDoc, setHistoryDoc] = useState<OfficeDocumentItem | null>(null);
  const [historyRevisions, setHistoryRevisions] = useState<MergedRevisionEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [restoringVersion, setRestoringVersion] = useState<number | null>(null);

  const [filter, setFilter] = useState<FilterKey>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [documents, setDocuments] = useState<OfficeDocumentItem[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [listError, setListError] = useState("");

  const [openTabs, setOpenTabs] = useState<OpenTab[]>([]);
  const [activeTabId, setActiveTabId] = useState<number | null>(null);
  const [chromeCollapsed, setChromeCollapsed] = useState(false);
  const [textSaveMessage, setTextSaveMessage] = useState("");

  // 새 문서 생성 모달
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDocType, setNewDocType] = useState<OfficeDocType>("DOCX");
  const [newDocxPreset, setNewDocxPreset] = useState<DocxPresetKey>("blank");
  const [newDocxHeaderFooter, setNewDocxHeaderFooter] = useState(true);
  const [newDocxColumns, setNewDocxColumns] = useState<1 | 2 | 3>(1);
  const [newDocxOrientation, setNewDocxOrientation] = useState<"portrait" | "landscape">("portrait");
  const [newDocxMargins, setNewDocxMargins] = useState<"normal" | "narrow" | "wide">("normal");
  const [newDocxFootnote, setNewDocxFootnote] = useState("");
  const [newPptxPreset, setNewPptxPreset] = useState<PptxPresetKey>("blank-16x9");
  const [newVisibility, setNewVisibility] = useState<"PRIVATE" | "DEPARTMENT" | "OFFICIAL">("PRIVATE");
  const [newContent, setNewContent] = useState("");

  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState("");

  const openedDoc = openTabs.find((t) => t.doc.id === activeTabId) || null;
  const isEditingDoc = Boolean(openedDoc && section === "documents");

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
        // CORE-03: 열기 시 현재 버전의 로컬 스냅샷이 없으면 최초 스냅샷을 1회 기록
        if (["HTML", "MD", "TXT"].includes(detail.document.doc_type)) {
          const text = detail.text_content ?? "";
          void saveRevisionSnapshot({
            docId: detail.document.id,
            version: detail.document.version,
            fileSize: new TextEncoder().encode(text).byteLength,
            note: `v${detail.document.version} 열기 스냅샷`,
            createdAt: detail.document.updated_at,
            encoding: "utf8",
            content: text,
          }).catch(() => {});
        } else {
          void api
            .getDocumentBytes(docId)
            .then(({ buffer }) => {
              if (buffer.byteLength === 0) return;
              const bytes = new Uint8Array(buffer);
              return saveRevisionSnapshot({
                docId: detail.document.id,
                version: detail.document.version,
                fileSize: bytes.byteLength,
                note: `v${detail.document.version} 열기 스냅샷`,
                createdAt: detail.document.updated_at,
                encoding: "base64",
                content: encodeBytesToBase64(bytes),
              });
            })
            .catch(() => {});
        }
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
      const trimmedTitle = newTitle.trim();
      const res = await api.createDocument({
        title: trimmedTitle,
        doc_type: newDocType,
        visibility: newVisibility,
        department_id: deptId,
        content: newContent,
      });
      if (
        newDocType === "DOCX" &&
        (newDocxPreset !== "blank" ||
          newDocxHeaderFooter ||
          newDocxColumns > 1 ||
          newDocxOrientation !== "portrait" ||
          newDocxMargins !== "normal" ||
          newDocxFootnote.trim().length > 0)
      ) {
        const presetBytes = await buildDocxPresetBytes(newDocxPreset, trimmedTitle, {
          includeHeaderFooter: newDocxHeaderFooter,
          columns: newDocxColumns,
          orientation: newDocxOrientation,
          margins: newDocxMargins,
          footnoteText: newDocxFootnote.trim() || undefined,
        });
        await api.saveDocumentBytes(res.document.id, presetBytes, {
          expectedEtag: res.document.remote_etag,
          note: `DOCX 양식 프리셋(${newDocxPreset}, ${newDocxColumns}단, ${newDocxOrientation === "landscape" ? "가로" : "세로"}) 적용`,
        });
      } else if (newDocType === "PPTX" && newPptxPreset !== "blank-16x9") {
        const presetBytes = await buildPptxPresetBytes(newPptxPreset, trimmedTitle);
        await api.saveDocumentBytes(res.document.id, presetBytes, {
          expectedEtag: res.document.remote_etag,
          note: `PPTX 테마 프리셋(${newPptxPreset}) 적용`,
        });
      }
      setCreateOpen(false);
      setNewTitle("");
      setNewContent("");
      setNewDocxPreset("blank");
      setNewDocxColumns(1);
      setNewDocxOrientation("portrait");
      setNewDocxMargins("normal");
      setNewDocxFootnote("");
      setNewPptxPreset("blank-16x9");
      await refreshDocuments();
      await handleOpenDoc(res.document.id);
    } catch (err) {
      setListError(err instanceof Error ? err.message : "문서 생성에 실패했습니다.");
    }
  };

  const handleDuplicateDoc = async (doc: OfficeDocumentItem) => {
    setListError("");
    try {
      const copyTitle = `${doc.title} (사본)`;
      if (["HTML", "MD", "TXT"].includes(doc.doc_type)) {
        const detail = await api.getDocument(doc.id);
        await api.createDocument({
          title: copyTitle,
          doc_type: doc.doc_type,
          visibility: doc.visibility,
          content: detail.text_content ?? "",
        });
      } else {
        const { buffer } = await api.getDocumentBytes(doc.id);
        const created = await api.createDocument({
          title: copyTitle,
          doc_type: doc.doc_type,
          visibility: doc.visibility,
        });
        if (buffer.byteLength > 0) {
          await api.saveDocumentBytes(created.document.id, new Uint8Array(buffer), {
            expectedEtag: created.document.remote_etag,
            note: `"${doc.title}" 사본 복제`,
          });
        }
      }
      await refreshDocuments();
    } catch (err) {
      setListError(err instanceof Error ? err.message : "문서 복제에 실패했습니다.");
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
      void saveRevisionSnapshot({
        docId: res.document.id,
        version: res.document.version,
        fileSize: new TextEncoder().encode(openedDoc.content).byteLength,
        note: "웹 편집 저장",
        createdAt: res.document.updated_at,
        encoding: "utf8",
        content: openedDoc.content,
      }).catch(() => {});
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

  // CORE-04: 소프트 삭제(휴지통 이동) / 복원 / 영구 삭제
  const handleMoveToTrash = (doc: OfficeDocumentItem) => {
    const next: Record<string, TrashedDocMeta> = {
      ...trashMap,
      [String(doc.id)]: { docId: doc.id, trashedAt: new Date().toISOString() },
    };
    setTrashMap(next);
    saveTrashMap(next);
    handleCloseTab(doc.id);
  };

  const handleRestoreFromTrash = (docId: number) => {
    const next = { ...trashMap };
    delete next[String(docId)];
    setTrashMap(next);
    saveTrashMap(next);
  };

  const handleDeleteDoc = async (doc: OfficeDocumentItem) => {
    // 일반 보기에서는 휴지통으로 이동, 휴지통에서는 영구 삭제
    if (!trashMap[String(doc.id)]) {
      handleMoveToTrash(doc);
      return;
    }
    const ok = window.confirm(`"${doc.title}" 문서를 영구 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.`);
    if (!ok) return;
    try {
      await api.deleteDocument(doc.id);
      await deleteRevisionSnapshots(doc.id).catch(() => {});
      handleRestoreFromTrash(doc.id);
      handleCloseTab(doc.id);
      await refreshDocuments();
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "문서 영구 삭제에 실패했습니다.");
    }
  };

  const handleEmptyTrash = async () => {
    const trashedDocs = documents.filter((d) => Boolean(trashMap[String(d.id)]));
    if (trashedDocs.length === 0) return;
    const ok = window.confirm(`휴지통의 문서 ${trashedDocs.length}건을 모두 영구 삭제하시겠습니까?`);
    if (!ok) return;
    for (const d of trashedDocs) {
      try {
        await api.deleteDocument(d.id);
        await deleteRevisionSnapshots(d.id).catch(() => {});
      } catch {
        // continue purging remaining items
      }
    }
    setTrashMap({});
    saveTrashMap({});
    await refreshDocuments();
  };

  const handleCreateFolder = () => {
    const name = window.prompt("새 폴더 이름을 입력하세요:");
    if (!name) return;
    const trimmed = name.trim();
    if (!trimmed || folders.includes(trimmed)) return;
    const next = [...folders, trimmed];
    setFolders(next);
    saveFolders(next);
    setSelectedFolder(trimmed);
  };

  const handleAssignFolder = (docId: number, folderName: string) => {
    const next = { ...docFolderMap };
    if (!folderName) {
      delete next[String(docId)];
    } else {
      next[String(docId)] = folderName;
    }
    setDocFolderMap(next);
    saveDocFolderMap(next);
  };

  // CORE-03: 버전 히스토리 열기 및 복원
  const handleOpenHistory = async (doc: OfficeDocumentItem) => {
    setHistoryDoc(doc);
    setHistoryLoading(true);
    setHistoryRevisions([]);
    try {
      const [detail, localSnaps] = await Promise.all([
        api.getDocument(doc.id),
        listRevisionSnapshots(doc.id),
      ]);
      const mergedMap = new Map<number, MergedRevisionEntry>();
      for (const rev of detail.revisions ?? []) {
        mergedMap.set(rev.version_number, {
          version: rev.version_number,
          fileSize: rev.file_size,
          note: rev.note,
          createdAt: rev.created_at,
        });
      }
      for (const snap of localSnaps) {
        const existing = mergedMap.get(snap.version);
        mergedMap.set(snap.version, {
          version: snap.version,
          fileSize: snap.fileSize || existing?.fileSize || 0,
          note: snap.note || existing?.note || "문서 저장",
          createdAt: snap.createdAt || existing?.createdAt || doc.updated_at,
          snapshot: snap,
        });
      }
      const list = Array.from(mergedMap.values()).sort((a, b) => b.version - a.version);
      setHistoryRevisions(list);
    } catch (err) {
      setListError(err instanceof Error ? err.message : "버전 기록을 불러오지 못했습니다.");
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleRestoreVersion = async (snapshot: LocalRevisionSnapshot) => {
    if (!historyDoc) return;
    setRestoringVersion(snapshot.version);
    try {
      let savedDoc: OfficeDocumentItem;
      if (snapshot.encoding === "utf8") {
        const res = await api.updateDocument(historyDoc.id, {
          content: snapshot.content,
          note: `v${snapshot.version}에서 복원`,
        });
        savedDoc = res.document;
        updateTab(historyDoc.id, (t) => ({ ...t, doc: savedDoc, content: snapshot.content }));
      } else {
        const bytes = decodeBase64ToBytes(snapshot.content);
        const res = await api.saveDocumentBytes(historyDoc.id, bytes, {
          note: `v${snapshot.version}에서 복원`,
        });
        savedDoc = res.document;
        updateTab(historyDoc.id, (t) => ({ ...t, doc: savedDoc }));
      }
      await saveRevisionSnapshot({
        docId: savedDoc.id,
        version: savedDoc.version,
        fileSize: snapshot.fileSize,
        note: `v${snapshot.version}에서 복원`,
        createdAt: savedDoc.updated_at,
        encoding: snapshot.encoding,
        content: snapshot.content,
      }).catch(() => {});
      setHistoryDoc(savedDoc);
      await refreshDocuments();
      await handleOpenHistory(savedDoc);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : "이전 버전 복원에 실패했습니다.");
    } finally {
      setRestoringVersion(null);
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
      <WorkspaceChromeContext.Provider value={{ chromeCollapsed, setChromeCollapsed }}>
        <div className="hanabok-office-root flex flex-col h-full min-h-0 bg-[#f7f6f2]">
          <input
            ref={uploadInputRef}
            type="file"
            accept=".docx,.xlsx,.pptx,.hwp,.hwpx,.pdf,.html,.md,.txt"
            onChange={(e) => void handleUploadFile(e)}
            className="hidden"
          />

          {/* 문서 편집 중: Google Docs/Sheets/Slides 스타일 초슬림 단일 30px 탭 바 (헤더 접기 시 완전 숨김) */}
          {isEditingDoc ? (
            !chromeCollapsed && (
              <div className="bg-[#f0f4f9] border-b border-[#dfe6f0] px-2 h-[30px] flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-1 min-w-0 overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setChromeCollapsed(false);
                      setSection("documents");
                      setActiveTabId(null);
                    }}
                    className="p-1 rounded hover:bg-[#dfe7f5] inline-flex items-center shrink-0 transition-colors"
                    title="하나복오피스 문서함으로 이동"
                    aria-label="하나복오피스 홈으로 이동"
                  >
                    <img
                      src={hanabokLogoMark}
                      alt=""
                      aria-hidden="true"
                      className="h-[18px] w-auto object-contain shrink-0"
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setChromeCollapsed(false);
                      setActiveTabId(null);
                    }}
                    className="px-2 py-0.5 text-[11px] font-semibold rounded-[4px] bg-white/70 hover:bg-white text-[#4b4940] hover:text-[#1b3c73] border border-[#dce3ee] inline-flex items-center gap-1 shrink-0 transition-colors"
                  >
                    <FolderOpen className="w-3 h-3" />
                    문서 목록
                  </button>

                  {openTabs.map((tab) => {
                    const active = tab.doc.id === activeTabId;
                    return (
                      <div
                        key={tab.doc.id}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] rounded-[4px] border shrink-0 max-w-52 transition-colors ${
                          active
                            ? "bg-white border-[#cfd9e8] text-[#1b3c73] font-semibold shadow-2xs"
                            : "bg-transparent border-transparent text-slate-600 hover:bg-white/60"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setActiveTabId(tab.doc.id)}
                          className="inline-flex items-center gap-1 truncate"
                        >
                          <span className={`px-1 py-0.25 rounded text-[9px] font-bold leading-tight ${badgeClass(tab.doc.doc_type)}`}>
                            {tab.doc.doc_type}
                          </span>
                          <span className="truncate">{tab.doc.title}</span>
                          <span className="text-[10px] text-slate-400">v{tab.doc.version}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleOpenHistory(tab.doc)}
                          title="버전 기록 조회 및 복원"
                          aria-label="버전 기록"
                          className="p-0.5 rounded hover:bg-slate-200/80 text-slate-500"
                        >
                          <History className="w-2.5 h-2.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleReloadLatest(tab.doc.id)}
                          title="최신 버전 다시 불러오기"
                          className="p-0.5 rounded hover:bg-slate-200/80 text-slate-400 hover:text-slate-700"
                        >
                          <RefreshCw className="w-2.5 h-2.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCloseTab(tab.doc.id)}
                          aria-label={`${tab.doc.title} 탭 닫기`}
                          className="p-0.5 rounded hover:bg-slate-200/80 text-slate-400 hover:text-slate-700"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => uploadInputRef.current?.click()}
                    title="로컬 파일 열기"
                    aria-label="로컬 파일 열기"
                    className="px-2 py-0.5 rounded-[4px] border border-[#d6deeb] bg-white hover:bg-[#e8eef7] text-slate-700 text-[11px] font-medium inline-flex items-center gap-1 transition-colors"
                  >
                    <Upload className="w-3 h-3" />
                    <span className="hidden sm:inline">열기</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openCreateModal("DOCX")}
                    title="새 문서 만들기"
                    className="px-2 py-0.5 rounded-[4px] bg-[#1b3c73] hover:bg-[#142d57] text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                    <span className="hidden sm:inline">새 문서</span>
                  </button>
                </div>
              </div>
            )
          ) : (
            <>
              {/* 문서함 / 템플릿 목록 화면: 메인 화이트 네비게이션 헤더 */}
              <div className="bg-white border-b border-[#e5e4de] px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-5 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      setSection("documents");
                      setActiveTabId(null);
                    }}
                    className="flex items-center gap-2.5 text-left group shrink-0"
                    aria-label="하나복오피스 홈으로 이동"
                  >
                    {/* 하나님나라복음 DNA NETWORK 공식 로고 */}
                    <img
                      src={hanabokLogoMark}
                      alt=""
                      aria-hidden="true"
                      className="h-[30px] w-auto object-contain shrink-0"
                    />
                    <div className="leading-tight">
                      <div className="text-[15px] font-bold text-[#1b3c73] tracking-tight group-hover:text-[#21579a] transition-colors">
                        하나복오피스
                      </div>
                      <div className="text-[9px] font-medium tracking-[0.14em] text-[#7a7768] uppercase">
                        DNA NETWORK OFFICE
                      </div>
                    </div>
                  </button>

                  <nav aria-label="오피스 주 메뉴" className="flex items-center gap-1 sm:gap-2 text-[13px]">
                    <button
                      type="button"
                      onClick={() => {
                        setSection("documents");
                        setActiveTabId(null);
                      }}
                      className={`px-3 py-1.5 font-semibold border-b-2 transition-colors ${
                        section === "documents" && activeTabId === null
                          ? "border-[#1b3c73] text-[#1b3c73]"
                          : "border-transparent text-[#4b4940] hover:text-[#1b3c73]"
                      }`}
                    >
                      문서함
                    </button>
                    {templatesApi && (
                      <button
                        type="button"
                        onClick={() => setSection("templates")}
                        className={`px-3 py-1.5 font-semibold border-b-2 inline-flex items-center gap-1.5 transition-colors ${
                          section === "templates"
                            ? "border-[#1b3c73] text-[#1b3c73]"
                            : "border-transparent text-[#4b4940] hover:text-[#1b3c73]"
                        }`}
                      >
                        <LayoutTemplate className="w-3.5 h-3.5" />
                        템플릿 · 바인딩
                      </button>
                    )}
                    <span className="hidden md:inline text-[#d8d6cc] mx-1">|</span>
                    <button
                      type="button"
                      onClick={() => openCreateModal("HWPX")}
                      className="hidden md:inline-flex px-2.5 py-1.5 font-medium text-[#4b4940] hover:text-[#1b3c73] transition-colors"
                    >
                      한글
                    </button>
                    <button
                      type="button"
                      onClick={() => openCreateModal("DOCX")}
                      className="hidden md:inline-flex px-2.5 py-1.5 font-medium text-[#4b4940] hover:text-[#21579a] transition-colors"
                    >
                      워드
                    </button>
                    <button
                      type="button"
                      onClick={() => openCreateModal("XLSX")}
                      className="hidden md:inline-flex px-2.5 py-1.5 font-medium text-[#4b4940] hover:text-[#2e8b6e] transition-colors"
                    >
                      엑셀
                    </button>
                    <button
                      type="button"
                      onClick={() => openCreateModal("PPTX")}
                      className="hidden md:inline-flex px-2.5 py-1.5 font-medium text-[#4b4940] hover:text-[#c9565b] transition-colors"
                    >
                      PPT
                    </button>
                  </nav>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => uploadInputRef.current?.click()}
                    className="px-3.5 py-2 rounded-[3px] border border-[#d6d4ca] bg-white hover:bg-[#f7f6f2] text-[#3a3830] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    로컬 파일 열기
                  </button>
                  <button
                    type="button"
                    onClick={() => openCreateModal("DOCX")}
                    className="px-4 py-2 rounded-[3px] bg-[#1b3c73] hover:bg-[#142d57] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shadow-2xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    새 문서 만들기
                  </button>
                </div>
              </div>

              {/* 열린 문서 멀티 탭 바 (문서함 보기 상태에서 열린 탭이 있을 때) */}
              {section === "documents" && openTabs.length > 0 && (
                <div className="bg-[#efeee8] border-b border-[#e0dfd7] px-3 pt-1.5 flex items-center gap-1 overflow-x-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => setActiveTabId(null)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-t-[4px] border border-b-0 inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                      activeTabId === null
                        ? "bg-white border-[#dfddd4] text-[#1b3c73]"
                        : "bg-[#e6e4dc] border-transparent text-[#56533e] hover:text-[#1b3c73]"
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
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-t-[4px] border border-b-0 shrink-0 max-w-56 transition-colors ${
                          active
                            ? "bg-white border-[#dfddd4] text-[#1b3c73] font-semibold"
                            : "bg-[#e6e4dc] border-transparent text-[#56533e] hover:bg-[#dedcd2]"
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
                          onClick={() => void handleOpenHistory(tab.doc)}
                          title="버전 기록 조회 및 복원"
                          aria-label="버전 기록"
                          className="p-0.5 rounded hover:bg-slate-200 text-slate-500"
                        >
                          <History className="w-3 h-3" />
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
            </>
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
            <div className="max-w-6xl mx-auto space-y-5 pb-8">
              {/* 하나님나라복음 히어로 배너 (hanabok_design.png 와인·크림 무드 반영) */}
              <section className="relative overflow-hidden rounded-[6px] bg-gradient-to-r from-[#6f2239] via-[#8a334e] to-[#6f2239] text-white px-6 sm:px-8 py-6 shadow-xs">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-12 -top-16 w-72 h-72 rounded-full bg-white/10"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute right-10 -bottom-20 w-56 h-56 rounded-full border-[18px] border-white/10"
                />
                <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1.5 max-w-2xl">
                    <p className="text-[11px] font-semibold tracking-[0.16em] text-rose-100/90 uppercase">
                      {host?.church?.name || "하나님나라복음 DNA NETWORK"}
                    </p>
                    <h1
                      className="text-xl sm:text-2xl font-bold tracking-tight text-white"
                      style={{ fontFamily: "var(--hanabok-font-serif)" }}
                    >
                      교회와 공동체를 위한 하나복 문서 작업실
                    </h1>
                    <p className="text-xs sm:text-sm text-rose-50/90 leading-relaxed">
                      한글(HWPX) · 워드(DOCX) · 엑셀(XLSX) · 프레젠테이션(PPTX) 문서를 설치 없이 브라우저에서 바로 작성하고 공유하세요.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openCreateModal("DOCX")}
                      className="px-4 py-2.5 rounded-[3px] bg-white text-[#1b3c73] hover:bg-[#f7f6f2] text-xs font-bold inline-flex items-center gap-1.5 transition-colors shadow-xs"
                    >
                      <Plus className="w-4 h-4" />
                      새 문서 작성
                    </button>
                    <button
                      type="button"
                      onClick={() => uploadInputRef.current?.click()}
                      className="px-4 py-2.5 rounded-[3px] bg-white/15 hover:bg-white/25 text-white border border-white/30 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Upload className="w-4 h-4" />
                      파일 불러오기
                    </button>
                  </div>
                </div>
              </section>

              {/* hanabok_design.png 시그니처 기하학 컬러 카드 (민트 / 로열블루 / 코랄 / 딥네이비) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <QuickCreateCard
                  variant="mint"
                  icon={<FileSpreadsheet className="w-5 h-5 text-white" />}
                  title="새 스프레드시트"
                  subtitle="예산·재정·일정표 (XLSX)"
                  onClick={() => openCreateModal("XLSX")}
                />
                <QuickCreateCard
                  variant="blue"
                  icon={<FileCode2 className="w-5 h-5 text-white" />}
                  title="새 워드 문서"
                  subtitle="공문·회의록·기획안 (DOCX)"
                  onClick={() => openCreateModal("DOCX")}
                />
                <QuickCreateCard
                  variant="coral"
                  icon={<Presentation className="w-5 h-5 text-white" />}
                  title="새 프레젠테이션"
                  subtitle="강의·예배·교육 자료 (PPTX)"
                  onClick={() => openCreateModal("PPTX")}
                />
                <QuickCreateCard
                  variant="navy"
                  icon={<FileText className="w-5 h-5 text-white" />}
                  title="새 한글 문서"
                  subtitle="한글 양식·보고서 (HWPX)"
                  onClick={() => openCreateModal("HWPX")}
                />
              </div>

              {/* 검색 & 형식 필터 + CORE-04 뷰 전환(전체/최근/즐겨찾기/휴지통) 및 폴더 분류 */}
              <section className="bg-white rounded-[6px] border border-[#e5e4de] p-4 sm:p-5 space-y-4 shadow-2xs">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#efeee8]">
                  <div className="inline-flex flex-wrap items-center gap-1 bg-[#f3f2ec] p-1 rounded-[4px] text-xs">
                    <button
                      type="button"
                      onClick={() => setLibraryView("all")}
                      className={`px-2.5 py-1 rounded-[3px] font-semibold inline-flex items-center gap-1 transition-colors ${
                        libraryView === "all"
                          ? "bg-white text-[#1b3c73] shadow-2xs"
                          : "text-[#56533e] hover:text-[#1b3c73]"
                      }`}
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      전체 문서 ({documents.filter((d) => !trashMap[String(d.id)]).length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setLibraryView("recent")}
                      className={`px-2.5 py-1 rounded-[3px] font-semibold inline-flex items-center gap-1 transition-colors ${
                        libraryView === "recent"
                          ? "bg-white text-[#1b3c73] shadow-2xs"
                          : "text-[#56533e] hover:text-[#1b3c73]"
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      최근 문서
                    </button>
                    <button
                      type="button"
                      onClick={() => setLibraryView("starred")}
                      className={`px-2.5 py-1 rounded-[3px] font-semibold inline-flex items-center gap-1 transition-colors ${
                        libraryView === "starred"
                          ? "bg-white text-[#1b3c73] shadow-2xs"
                          : "text-[#56533e] hover:text-[#1b3c73]"
                      }`}
                    >
                      <Star className="w-3.5 h-3.5" />
                      즐겨찾기 ({documents.filter((d) => !trashMap[String(d.id)] && d.is_starred).length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setLibraryView("trash")}
                      className={`px-2.5 py-1 rounded-[3px] font-semibold inline-flex items-center gap-1 transition-colors ${
                        libraryView === "trash"
                          ? "bg-white text-rose-700 shadow-2xs"
                          : "text-[#56533e] hover:text-rose-700"
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      휴지통 ({documents.filter((d) => Boolean(trashMap[String(d.id)])).length})
                    </button>
                  </div>

                  {libraryView === "trash" ? (
                    <button
                      type="button"
                      onClick={() => void handleEmptyTrash()}
                      className="px-2.5 py-1 rounded-[3px] bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold"
                    >
                      휴지통 비우기
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1 text-xs">
                      <button
                        type="button"
                        onClick={() => setSelectedFolder("__ALL__")}
                        className={`px-2 py-1 rounded-[3px] inline-flex items-center gap-1 transition-colors ${
                          selectedFolder === "__ALL__"
                            ? "bg-[#1b3c73] text-white font-semibold"
                            : "bg-[#f3f2ec] text-[#56533e] hover:bg-[#e6e4dc]"
                        }`}
                      >
                        전체 폴더
                      </button>
                      {folders.map((folderName) => (
                        <button
                          key={folderName}
                          type="button"
                          onClick={() => setSelectedFolder(folderName)}
                          className={`px-2 py-1 rounded-[3px] inline-flex items-center gap-1 transition-colors ${
                            selectedFolder === folderName
                              ? "bg-[#1b3c73] text-white font-semibold"
                              : "bg-[#f3f2ec] text-[#56533e] hover:bg-[#e6e4dc]"
                          }`}
                        >
                          <Folder className="w-3 h-3" />
                          {folderName}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={handleCreateFolder}
                        className="px-2 py-1 rounded-[3px] border border-dashed border-[#c8c5b8] text-[#56533e] hover:border-[#1b3c73] hover:text-[#1b3c73] inline-flex items-center gap-1"
                        title="새 폴더 추가"
                      >
                        <FolderPlus className="w-3 h-3" />
                        새 폴더
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#efeee8]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {FILTERS.map((f) => (
                      <button
                        key={f.key}
                        type="button"
                        onClick={() => setFilter(f.key)}
                        className={`px-3 py-1.5 rounded-[3px] text-xs font-semibold transition-colors ${
                          filter === f.key
                            ? "bg-[#1b3c73] text-white"
                            : "bg-[#f3f2ec] text-[#4b4940] hover:bg-[#e6e4dc]"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search className="w-4 h-4 text-[#8c897a] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="문서 제목 검색..."
                      className="w-full pl-9 pr-3 py-1.5 rounded-[3px] border border-[#d6d4ca] text-xs bg-white focus:border-[#1b3c73]"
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
                          <th className="py-2 px-3">폴더</th>
                          <th className="py-2 px-3">형식</th>
                          <th className="py-2 px-3">버전</th>
                          <th className="py-2 px-3">크기</th>
                          <th className="py-2 px-3">작성자</th>
                          <th className="py-2 pl-3 text-right">작업</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(() => {
                          let visible = documents.filter((d) =>
                            libraryView === "trash"
                              ? Boolean(trashMap[String(d.id)])
                              : !trashMap[String(d.id)],
                          );
                          if (libraryView !== "trash" && selectedFolder !== "__ALL__") {
                            visible = visible.filter(
                              (d) => docFolderMap[String(d.id)] === selectedFolder,
                            );
                          }
                          if (libraryView === "starred") {
                            visible = visible.filter((d) => d.is_starred);
                          } else if (libraryView === "recent") {
                            visible = [...visible]
                              .sort((a, b) =>
                                (b.last_opened_at || b.updated_at).localeCompare(
                                  a.last_opened_at || a.updated_at,
                                ),
                              )
                              .slice(0, 10);
                          }
                          return visible;
                        })().map((doc) => (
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
                              <select
                                aria-label={`${doc.title} 폴더 지정`}
                                value={docFolderMap[String(doc.id)] ?? ""}
                                onChange={(e) => handleAssignFolder(doc.id, e.target.value)}
                                className="px-1.5 py-0.5 rounded border border-slate-200 bg-white text-[11px] text-slate-600"
                              >
                                <option value="">미분류</option>
                                {folders.map((f) => (
                                  <option key={f} value={f}>
                                    {f}
                                  </option>
                                ))}
                              </select>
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
                              {libraryView === "trash" ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleRestoreFromTrash(doc.id)}
                                    className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold inline-flex items-center gap-1"
                                  >
                                    <RotateCcw className="w-3 h-3" />
                                    복원
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteDoc(doc)}
                                    aria-label="영구 삭제"
                                    title="영구 삭제"
                                    className="px-2 py-1 rounded-md bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold"
                                  >
                                    영구 삭제
                                  </button>
                                </>
                              ) : (
                                <>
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
                                    onClick={() => void handleOpenHistory(doc)}
                                    aria-label="버전 기록"
                                    title="버전 기록 조회 및 복원"
                                    className="p-1.5 rounded text-slate-500 hover:bg-slate-100"
                                  >
                                    <History className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleDuplicateDoc(doc)}
                                    aria-label="사본 복제"
                                    title="사본 복제"
                                    className="p-1.5 rounded text-slate-500 hover:bg-slate-100"
                                  >
                                    <Copy className="w-3.5 h-3.5" />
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
                                    aria-label="휴지통으로 이동"
                                    title="휴지통으로 이동"
                                    className="p-1.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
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
                {newDocType === "DOCX" && (
                  <div className="space-y-2.5">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">
                        워드 양식 프리셋
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {DOCX_PRESETS.map((preset) => (
                          <button
                            key={preset.key}
                            type="button"
                            onClick={() => {
                              setNewDocxPreset(preset.key);
                              if (preset.key === "bulletin") setNewDocxColumns(2);
                              else if (newDocxColumns === 2) setNewDocxColumns(1);
                            }}
                            className={`p-2 rounded-[4px] border text-left transition-colors ${
                              newDocxPreset === preset.key
                                ? "border-[#1b3c73] bg-[#f0f4fa] text-[#1b3c73]"
                                : "border-slate-200 hover:border-slate-300 text-slate-700"
                            }`}
                          >
                            <div className="text-xs font-bold">{preset.label}</div>
                            <div className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">
                              {preset.description}
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-600">
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newDocxHeaderFooter}
                          onChange={(e) => setNewDocxHeaderFooter(e.target.checked)}
                          className="rounded border-slate-300"
                        />
                        머리글·바닥글 및 페이지 번호 포함
                      </label>
                      <label className="inline-flex items-center gap-1.5">
                        <span>단 구성:</span>
                        <select
                          value={newDocxColumns}
                          onChange={(e) => setNewDocxColumns(Number(e.target.value) as 1 | 2 | 3)}
                          className="px-2 py-0.5 rounded border border-slate-300 bg-white text-xs"
                        >
                          <option value={1}>1단 (기본)</option>
                          <option value={2}>2단 (주보·소식지)</option>
                          <option value={3}>3단</option>
                        </select>
                      </label>
                      <label className="inline-flex items-center gap-1.5">
                        <span>용지:</span>
                        <select
                          value={newDocxOrientation}
                          onChange={(e) => setNewDocxOrientation(e.target.value as "portrait" | "landscape")}
                          className="px-2 py-0.5 rounded border border-slate-300 bg-white text-xs"
                        >
                          <option value="portrait">세로</option>
                          <option value="landscape">가로</option>
                        </select>
                      </label>
                      <label className="inline-flex items-center gap-1.5">
                        <span>여백:</span>
                        <select
                          value={newDocxMargins}
                          onChange={(e) => setNewDocxMargins(e.target.value as "normal" | "narrow" | "wide")}
                          className="px-2 py-0.5 rounded border border-slate-300 bg-white text-xs"
                        >
                          <option value="normal">보통</option>
                          <option value="narrow">좁게</option>
                          <option value="wide">넓게</option>
                        </select>
                      </label>
                    </div>
                    <div>
                      <input
                        type="text"
                        value={newDocxFootnote}
                        onChange={(e) => setNewDocxFootnote(e.target.value)}
                        placeholder="각주 내용 (선택 · 입력 시 word/footnotes.xml 자동 생성)"
                        className="w-full px-2.5 py-1.5 rounded border border-slate-200 text-xs"
                      />
                    </div>
                  </div>
                )}
                {newDocType === "PPTX" && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      프레젠테이션 테마·비율 프리셋
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {PPTX_PRESETS.map((preset) => (
                        <button
                          key={preset.key}
                          type="button"
                          onClick={() => setNewPptxPreset(preset.key)}
                          className={`p-2 rounded-[4px] border text-left transition-colors ${
                            newPptxPreset === preset.key
                              ? "border-[#1b3c73] bg-[#f0f4fa] text-[#1b3c73]"
                              : "border-slate-200 hover:border-slate-300 text-slate-700"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold">{preset.label}</span>
                            <span className="text-[10px] px-1 py-0.5 rounded bg-slate-100 text-slate-600">
                              {preset.aspect}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">
                            {preset.description}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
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
                  className="px-4 py-2 rounded-[3px] bg-[#1b3c73] text-white text-sm font-semibold hover:bg-[#142d57] transition-colors"
                >
                  생성
                </button>
              </div>
            </div>
          </div>
        )}
        {/* CORE-03: 버전 히스토리 조회 및 이전 버전 복원 드로어 */}
        {historyDoc && (
          <VersionHistoryDrawer
            doc={historyDoc}
            revisions={historyRevisions}
            loading={historyLoading}
            restoringVersion={restoringVersion}
            onRestore={handleRestoreVersion}
            onClose={() => setHistoryDoc(null)}
          />
        )}
      </div>
      </WorkspaceChromeContext.Provider>
    </OfficeStorage.Provider>
  );
}

type QuickCardVariant = "mint" | "blue" | "coral" | "navy";

const QUICK_CARD_STYLES: Record<QuickCardVariant, string> = {
  mint: "bg-[#44b592] hover:bg-[#3aa483]",
  blue: "bg-[#21579a] hover:bg-[#1a4882]",
  coral: "bg-[#ee7b80] hover:bg-[#e16b70]",
  navy: "bg-[#1b3c73] hover:bg-[#142d57]",
};

function QuickCreateCard({
  variant,
  icon,
  title,
  subtitle,
  onClick,
}: {
  variant: QuickCardVariant;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative overflow-hidden p-5 rounded-[4px] ${QUICK_CARD_STYLES[variant]} text-white text-left flex flex-col justify-between min-h-[104px] transition-all duration-200 shadow-xs hover:shadow-md`}
    >
      {/* hanabok_design.png 하단 카드 기하학 패턴 오버레이 */}
      {variant === "mint" && (
        <svg
          aria-hidden="true"
          viewBox="0 0 120 100"
          className="pointer-events-none absolute right-0 bottom-0 h-full w-28 opacity-25"
        >
          <circle cx="110" cy="95" r="78" fill="none" stroke="white" strokeWidth="14" />
          <circle cx="110" cy="95" r="50" fill="none" stroke="white" strokeWidth="12" />
          <circle cx="110" cy="95" r="24" fill="none" stroke="white" strokeWidth="10" />
        </svg>
      )}
      {variant === "blue" && (
        <svg
          aria-hidden="true"
          viewBox="0 0 120 100"
          className="pointer-events-none absolute right-0 top-0 h-full w-28 opacity-20"
        >
          <polygon points="40,100 120,0 120,100" fill="white" />
          <polygon points="82,0 120,0 120,38" fill="#ffffff" opacity="0.6" />
        </svg>
      )}
      {variant === "coral" && (
        <svg
          aria-hidden="true"
          viewBox="0 0 120 100"
          className="pointer-events-none absolute right-0 top-0 h-full w-28 opacity-20"
        >
          <polygon points="20,100 58,0 85,0 47,100" fill="white" />
          <polygon points="62,100 100,0 120,0 82,100" fill="white" />
        </svg>
      )}
      {variant === "navy" && (
        <svg
          aria-hidden="true"
          viewBox="0 0 120 100"
          className="pointer-events-none absolute right-0 bottom-0 h-full w-28 opacity-20"
        >
          <path d="M10 95C35 45 70 25 120 20V100H10Z" fill="white" />
        </svg>
      )}

      <div className="relative flex items-center justify-between gap-2">
        <span className="font-bold text-[15px] tracking-tight text-white">{title}</span>
        <span className="p-1.5 rounded-[3px] bg-white/15 shrink-0 group-hover:scale-105 transition-transform">
          {icon}
        </span>
      </div>
      <div className="relative text-xs text-white/90 mt-2 font-medium">{subtitle}</div>
    </button>
  );
}
