import { StrictMode, Suspense, lazy, useState, type ChangeEvent } from "react";
import { createRoot } from "react-dom/client";
import { FolderOpen, FilePlus2 } from "lucide-react";
import "./style.css";
import { OfficeStorage, createStorageFromPort } from "../../src/adapters/office/storage";
import type { OfficeFilePort } from "../../src/contracts/ports";
import type { OfficeDocType, OfficeDocumentItem } from "../../src/types/office";
import hanabokLogoMark from "../../src/assets/hanabok-logo-mark.png";

const DocxEditorPanel = lazy(() => import("../../src/components/DocxEditorPanel"));
const SpreadsheetPanel = lazy(() => import("../../src/components/SpreadsheetPanel"));
const PptxEditorPanel = lazy(() => import("../../src/components/PptxEditorPanel"));
const HwpEditorPanel = lazy(() => import("../../src/components/HwpEditorPanel"));
const PdfPreviewPanel = lazy(() => import("../../src/components/PdfPreviewPanel"));
const HtmlMarkdownEditorPanel = lazy(() => import("../../src/components/HtmlMarkdownEditorPanel"));

declare const __OFFICE_VERSION__: string;

const EXT_MAP: Record<string, OfficeDocType> = {
  ".docx": "DOCX",
  ".xlsx": "XLSX",
  ".pptx": "PPTX",
  ".hwp": "HWP",
  ".hwpx": "HWPX",
  ".pdf": "PDF",
  ".html": "HTML",
  ".htm": "HTML",
  ".md": "MD",
  ".txt": "TXT",
};

function makeLocalDoc(title: string, docType: OfficeDocType, size: number): OfficeDocumentItem {
  const now = new Date().toISOString();
  return {
    id: 1,
    title,
    doc_type: docType,
    doc_type_label: docType,
    mime_type: "application/octet-stream",
    visibility: "PRIVATE",
    visibility_label: "로컬 파일",
    created_by: { id: 0, username: "local", display_name: "로컬 사용자" },
    department: null,
    storage_provider: "WINDOWS_LOCAL",
    storage_folder_id: null,
    file_size: size,
    content_sha256: "",
    remote_etag: "1",
    sync_status: "LOCAL",
    version: 1,
    is_starred: false,
    approval_document_id: null,
    last_opened_at: now,
    created_at: now,
    updated_at: now,
  };
}

function createLocalMemoryPort(initialBytes: Uint8Array): OfficeFilePort {
  let data = new Uint8Array(initialBytes);
  let version = 1;
  return {
    async read() {
      return { buffer: data.slice().buffer, etag: String(version) };
    },
    async save(bytes, expectedEtag) {
      if (expectedEtag && expectedEtag !== String(version)) {
        throw new Error("파일이 외부에서 변경되었습니다 (CONFLICT). 다른 이름으로 저장하세요.");
      }
      data = new Uint8Array(bytes);
      version += 1;
      return { version, etag: String(version) };
    },
  };
}

function DesktopApp() {
  const [session, setSession] = useState<{
    doc: OfficeDocumentItem;
    storage: ReturnType<typeof createStorageFromPort>;
    textContent: string;
  } | null>(null);
  const [textStatus, setTextStatus] = useState("");
  const [error, setError] = useState("");

  const openLocalBytes = (name: string, bytes: Uint8Array) => {
    const dot = name.lastIndexOf(".");
    const ext = dot >= 0 ? name.slice(dot).toLowerCase() : "";
    const docType = EXT_MAP[ext];
    if (!docType) {
      setError(`지원하지 않는 확장자입니다: ${ext || "(없음)"}`);
      return;
    }
    setError("");
    const title = dot > 0 ? name.slice(0, dot) : name;
    const doc = makeLocalDoc(title, docType, bytes.byteLength);
    const port = createLocalMemoryPort(bytes);
    const storage = createStorageFromPort(doc, port);
    const textContent = ["HTML", "MD", "TXT"].includes(docType)
      ? new TextDecoder().decode(bytes)
      : "";
    setSession({ doc, storage, textContent });
  };

  const handleFileInput = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    openLocalBytes(file.name, new Uint8Array(await file.arrayBuffer()));
  };

  const handleCreateBlank = (docType: OfficeDocType) => {
    openLocalBytes(`새 문서.${docType.toLowerCase()}`, new Uint8Array(0));
  };

  if (!session) {
    return (
      <div className="hanabok-office-root h-dvh flex flex-col items-center justify-center bg-slate-50 p-6">
        <div className="max-w-lg w-full bg-white rounded-2xl border border-slate-200 p-8 shadow-xs space-y-5 text-center">
          <div className="flex flex-col items-center">
            <img
              src={hanabokLogoMark}
              alt="하나복오피스 로고"
              className="h-12 w-auto object-contain mb-2"
            />
            <span className="px-2.5 py-1 rounded bg-emerald-50 text-emerald-800 text-xs font-bold">
              하나복오피스 Desktop v{typeof __OFFICE_VERSION__ !== "undefined" ? __OFFICE_VERSION__ : "0.1.0"}
            </span>
            <h1 className="text-xl font-bold text-slate-900 mt-3">오프라인 로컬 문서 편집기</h1>
            <p className="text-xs text-slate-600 mt-1">
              네트워크 없이 로컬 파일을 열어 편집하고 사본을 저장합니다.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div className="flex flex-col gap-2.5">
            <label className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer">
              <FolderOpen className="w-4 h-4" />
              로컬 파일 열기 (.docx, .xlsx, .pptx, .hwpx, .pdf, .html, .md)
              <input
                type="file"
                accept=".docx,.xlsx,.pptx,.hwp,.hwpx,.pdf,.html,.md,.txt"
                onChange={(e) => void handleFileInput(e)}
                className="hidden"
              />
            </label>

            <div className="grid grid-cols-3 gap-2 pt-2">
              {(["DOCX", "XLSX", "PPTX"] as OfficeDocType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => handleCreateBlank(t)}
                  className="py-2 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold inline-flex items-center justify-center gap-1"
                >
                  <FilePlus2 className="w-3.5 h-3.5" />
                  새 {t}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const close = () => setSession(null);
  const canEdit = new URLSearchParams(window.location.search).get("readonly") !== "1";

  return (
    <OfficeStorage.Provider value={session.storage}>
      <div className="hanabok-office-root h-dvh w-screen overflow-hidden flex flex-col bg-white">
        <Suspense
          fallback={
            <div className="flex-1 flex items-center justify-center text-sm text-slate-600">
              편집기를 불러오는 중...
            </div>
          }
        >
          {session.doc.doc_type === "DOCX" && (
            <DocxEditorPanel
              document={session.doc}
              canEdit={canEdit}
              fullScreen
              onUpdated={(updated) => setSession((s) => (s ? { ...s, doc: updated } : s))}
              onClose={close}
            />
          )}
          {session.doc.doc_type === "XLSX" && (
            <SpreadsheetPanel
              document={session.doc}
              canEdit={canEdit}
              fullScreen
              onUpdated={(updated) => setSession((s) => (s ? { ...s, doc: updated } : s))}
              onClose={close}
            />
          )}
          {session.doc.doc_type === "PPTX" && (
            <PptxEditorPanel
              document={session.doc}
              canEdit={canEdit}
              fullScreen
              onUpdated={(updated) => setSession((s) => (s ? { ...s, doc: updated } : s))}
              onClose={close}
            />
          )}
          {(session.doc.doc_type === "HWP" || session.doc.doc_type === "HWPX") && (
            <HwpEditorPanel
              document={session.doc}
              canEdit={canEdit}
              fullScreen
              onUpdated={(updated) => setSession((s) => (s ? { ...s, doc: updated } : s))}
              onClose={close}
            />
          )}
          {session.doc.doc_type === "PDF" && (
            <PdfPreviewPanel document={session.doc} fullScreen onClose={close} />
          )}
          {["HTML", "MD", "TXT"].includes(session.doc.doc_type) && (
            <HtmlMarkdownEditorPanel
              document={session.doc}
              content={session.textContent}
              canEdit={canEdit}
              fullScreen
              saveMessage={textStatus}
              onChange={(next) => setSession((s) => (s ? { ...s, textContent: next } : s))}
              onSave={async () => {
                const bytes = new TextEncoder().encode(session.textContent);
                const { document: updated } = await session.storage.saveDocumentBytes(
                  session.doc.id,
                  bytes,
                  { expectedEtag: session.doc.remote_etag },
                );
                setSession((s) => (s ? { ...s, doc: updated } : s));
                setTextStatus(`저장 완료 (v${updated.version})`);
              }}
              onClose={close}
            />
          )}
        </Suspense>
      </div>
    </OfficeStorage.Provider>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <DesktopApp />
  </StrictMode>,
);
