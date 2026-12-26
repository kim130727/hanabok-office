import { History, RotateCcw, X } from "lucide-react";
import type { LocalRevisionSnapshot } from "../adapters/office/localWorkspaceMeta";
import type { OfficeDocumentItem } from "../types/office";

export interface MergedRevisionEntry {
  version: number;
  fileSize: number;
  note: string;
  createdAt: string;
  snapshot?: LocalRevisionSnapshot;
}

export interface VersionHistoryDrawerProps {
  doc: OfficeDocumentItem;
  revisions: MergedRevisionEntry[];
  loading: boolean;
  restoringVersion: number | null;
  onRestore: (snapshot: LocalRevisionSnapshot) => Promise<void>;
  onClose: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes <= 0) return "-";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function VersionHistoryDrawer({
  doc,
  revisions,
  loading,
  restoringVersion,
  onRestore,
  onClose,
}: VersionHistoryDrawerProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${doc.title} 버전 기록`}
      className="fixed inset-0 z-50 bg-slate-950/40 flex justify-end"
    >
      <div className="bg-white w-full max-w-md h-full shadow-2xl flex flex-col border-l border-[#e5e4de]">
        <div className="px-5 py-4 border-b border-[#e5e4de] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <History className="w-4 h-4 text-[#1b3c73] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-[#1b3c73] truncate">버전 기록</h2>
              <p className="text-[11px] text-slate-500 truncate">{doc.title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="버전 기록 닫기"
            className="p-1.5 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 text-xs">
          {loading ? (
            <p className="text-center text-slate-500 py-10">버전 기록을 불러오는 중...</p>
          ) : revisions.length === 0 ? (
            <p className="text-center text-slate-500 py-10">
              저장된 버전 기록이 없습니다. 문서를 편집하고 저장하면 버전이 자동으로 기록됩니다.
            </p>
          ) : (
            revisions.map((rev) => {
              const isCurrent = rev.version === doc.version;
              const isRestoring = restoringVersion === rev.version;
              return (
                <div
                  key={rev.version}
                  className={`rounded-[4px] border p-3 space-y-1.5 ${
                    isCurrent
                      ? "border-[#1b3c73] bg-[#f4f7fb]"
                      : "border-[#e5e4de] bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-[3px] bg-[#1b3c73] text-white text-[11px] font-bold">
                        v{rev.version}
                      </span>
                      {isCurrent && (
                        <span className="px-1.5 py-0.5 rounded-[3px] bg-[#44b592] text-white text-[10px] font-semibold">
                          현재 버전
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-500">{formatBytes(rev.fileSize)}</span>
                  </div>

                  <p className="text-slate-700 font-medium">{rev.note || "문서 저장"}</p>
                  <p className="text-[11px] text-slate-500">
                    {new Date(rev.createdAt).toLocaleString("ko-KR")}
                  </p>

                  {!isCurrent && rev.snapshot && (
                    <div className="pt-1.5">
                      <button
                        type="button"
                        disabled={restoringVersion !== null}
                        onClick={() => void onRestore(rev.snapshot!)}
                        className="px-2.5 py-1 rounded-[3px] bg-white border border-[#1b3c73] text-[#1b3c73] hover:bg-[#1b3c73] hover:text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors disabled:opacity-40"
                      >
                        <RotateCcw className="w-3 h-3" />
                        {isRestoring ? "복원 중..." : `v${rev.version}으로 복원`}
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="px-5 py-3 bg-[#f7f6f2] border-t border-[#e5e4de] text-[11px] text-slate-600">
          이전 버전으로 복원하면 기존 기록을 유지한 채 새 버전(v{doc.version + 1})으로 저장됩니다.
        </div>
      </div>
    </div>
  );
}
