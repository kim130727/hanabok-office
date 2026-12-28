import { TemplateGenerator } from "../../src/components/TemplateGenerator";
import { VersionHistoryDrawer } from "../../src/components/VersionHistoryDrawer";
import { MAX_SNAPSHOTS_PER_DOC, encodeBytesToBase64, decodeBase64ToBytes, type LocalRevisionSnapshot } from "../../src/adapters/office/localWorkspaceMeta";
import { changeFiles } from "../../src/adapters/office/fileLibrary";
import { FileLibrary, useFileLibrary } from "../../src/components/FileLibrary";
import { StrictMode, useRef, Suspense, lazy, useState, type ChangeEvent } from "react";
import { createRoot } from "react-dom/client";
import { FolderOpen, FilePlus2, History, Star } from "lucide-react";
import "./style.css";
import { OfficeStorage, createStorageFromPort } from "../../src/adapters/office/storage";
import { createMemoryOfficeFilePort } from "../../src/adapters/office/saveIntegrity";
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


type LocalSession = {
    doc: OfficeDocumentItem;
    storage: ReturnType<typeof createStorageFromPort>;
    textContent: string;
    revisions: LocalRevisionSnapshot[];
};

function DesktopApp() {
  const [session,setSession] = useState<LocalSession|null>(null);
  const [files,setFiles] = useState<LocalSession[]>([]);
  const [historyId,setHistoryId]=useState<number|null>(null);
  const history=files.find(file=>file.doc.id===historyId);
  const [restoring,setRestoring]=useState<number|null>(null);
  const nextId = useRef(1);
  const library = useFileLibrary();
  const canEdit = new URLSearchParams(window.location.search).get("readonly") !== "1";
  function open(item:LocalSession) {
    setTextStatus("");
    library.opened(item.doc.id);
    setSession(item);
  }
  const [textStatus, setTextStatus] = useState("");
  const [error, setError] = useState("");

  const openLocalBytes = (name: string, bytes: Uint8Array, openNow=true) => {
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
    doc.id = nextId.current++;
    const port = createMemoryOfficeFilePort(bytes);
    const storage = createStorageFromPort(doc, port);
    storage.recoveryScope = "desktop-local";
    const textContent = ["HTML", "MD", "TXT"].includes(docType)
      ? new TextDecoder().decode(bytes)
      : "";
    const revisions:LocalRevisionSnapshot[]=[];
    function record(saved:OfficeDocumentItem,data:Uint8Array,note:string) {
      revisions.unshift({key:saved.id+":"+saved.version,docId:saved.id,version:saved.version,
        fileSize:data.byteLength,note,createdAt:saved.updated_at,encoding:"base64",content:encodeBytesToBase64(data)});
      revisions.splice(MAX_SNAPSHOTS_PER_DOC);
    }
    record(doc,bytes,"열기 원본");
    const save=storage.saveDocumentBytes;
    storage.saveDocumentBytes=async(id,data,options)=>{
      const result=await save(id,data,options);
      record(result.document,data,options?.note || "문서 저장");
      return result;
    };
    const item={doc,storage,textContent,revisions};
    setFiles(prev=>[item,...prev]);
    if (openNow) open(item);
  };

  const handleFileInput = async (e: ChangeEvent<HTMLInputElement>) => {
    const selected=Array.from(e.target.files??[]);
    e.target.value = "";
    for (const file of selected) {
      try { openLocalBytes(file.name,new Uint8Array(await file.arrayBuffer()),selected.length===1); }
      catch { setError(file.name+" 파일을 읽을 수 없습니다."); }
    }
  };

  const handleCreateBlank = (docType: OfficeDocType) => {
    openLocalBytes(`새 문서.${docType.toLowerCase()}`, new Uint8Array(0));
  };

  if (!session) {
    return (
      <div className="hanabok-office-root h-dvh overflow-y-auto flex flex-col items-center bg-slate-50 p-4 sm:p-6">
        <div className="max-w-lg w-full shrink-0 my-auto bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-5 text-center">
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
              파일 하나를 선택하면 바로 열리고, 여러 개를 선택하면 현재 창의 파일함에 추가됩니다.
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
                type="file" multiple
                accept=".docx,.xlsx,.pptx,.hwp,.hwpx,.pdf,.html,.md,.txt"
                onChange={(e) => void handleFileInput(e)}
                className="hidden"
              />
            </label>

            {canEdit && <TemplateGenerator/>}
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
        {files.length>0 && <div className="w-full max-w-4xl shrink-0 mt-5 p-4 bg-white border border-slate-200 rounded-xl">
          <h2 className="font-bold">현재 창의 파일함</h2>
          <p className="text-xs text-slate-600 my-3">창을 닫거나 새로고침하면 목록과 사본이 사라집니다. 디스크 원본은 변경되지 않습니다.</p>
          {history && <VersionHistoryDrawer key={history.doc.version} doc={history.doc} canEdit={canEdit}
            revisions={history.revisions.map(snapshot=>({...snapshot,snapshot}))} loading={false}
            restoringVersion={restoring} onClose={()=>setHistoryId(null)}
            onMemo={async(snapshot,memo)=>{if(canEdit) snapshot.memo=memo.trim();}}
            onRestore={async(snapshot,reason)=>{
              if(!canEdit || !reason.trim()) return;
              setRestoring(snapshot.version);
              try {
                const data=decodeBase64ToBytes(snapshot.content);
                const {document:saved}=await history.storage.saveDocumentBytes(history.doc.id,data,{
                  expectedEtag:history.doc.remote_etag,note:"v"+snapshot.version+"에서 복원 · "+reason,
                });
                setFiles(prev=>prev.map(item=>item===history ? {...item,
                  doc:{...saved,is_starred:item.doc.is_starred},
                  textContent:["TXT","MD","HTML"].includes(saved.doc_type)?new TextDecoder().decode(data):"",
                }:item));
              } catch {window.alert("버전 복원에 실패했습니다.");}
              finally {setRestoring(null);}
            }}/>}
          <FileLibrary local library={library} readOnly={!canEdit} documents={files.map(item=>item.doc)}
            actions={doc=><>
              <button type="button" aria-label="버전 기록" className="p-2" onClick={()=>setHistoryId(doc.id)}><History size={16}/></button>
              <button type="button" aria-label="즐겨찾기" aria-pressed={doc.is_starred}
              className={"p-2 rounded hover:bg-slate-100 "+(doc.is_starred?"text-amber-500":"text-slate-500")}
              onClick={()=>setFiles(prev=>prev.map(item=>item.doc.id===doc.id
                ? {...item,doc:{...item.doc,is_starred:!item.doc.is_starred}} : item))}>
              <Star size={16} fill={doc.is_starred?"currentColor":"none"}/>
            </button></>}
            onOpen={id=>{const item=files.find(f=>f.doc.id===id); if(item)open(item);}}
            onTrash={async(op,ids)=>{
              library.commit(s=>changeFiles(s,op,ids));
              if(op==="purge") setFiles(prev=>prev.filter(item=>!ids.includes(item.doc.id)));
              return ids.length+"건 처리";
            }}/>
        </div>}
      </div>
    );
  }

  const close = () => {
    setFiles(prev=>prev.map(item=>item.doc.id===session.doc.id ? {...session,doc:{...session.doc,is_starred:item.doc.is_starred}} : item));
    setSession(null);
  };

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
