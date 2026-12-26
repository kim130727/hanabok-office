import { useCallback, useEffect, useRef, useState } from "react";
import { useOfficeStorage } from "../adapters/office/storage";
import {
  encodeBytesToBase64,
  saveRevisionSnapshot,
} from "../adapters/office/localWorkspaceMeta";
import type { OfficeDocumentItem } from "../types/office";

type Binary = ArrayBuffer | Uint8Array;

export interface UseOfficeFileShortcuts {
  onPrint?: () => void;
  onFind?: () => void;
  onReplace?: () => void;
  /** 자동 저장 디바운스 지연 시간(ms, 기본 8000ms) */
  autoSaveDelayMs?: number;
}

function download(data: Binary, title: string, extension: string) {
  const link = document.createElement("a");
  const url = URL.createObjectURL(new Blob([new Uint8Array(data)]));
  link.download = title.toLowerCase().endsWith("." + extension) ? title : title + "." + extension;
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export function useOfficeFile(
  doc: OfficeDocumentItem,
  format: "DOCX" | "XLSX" | "PPTX",
  canEdit: boolean,
  serialize: () => Promise<Binary | null | undefined>,
  onUpdated: (doc: OfficeDocumentItem) => void,
  options: UseOfficeFileShortcuts = {},
) {
  const workspaceApi = useOfficeStorage();
  const [message, setMessage] = useState("편집기 준비 중...");
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(true);
  const [lastSavedAt, setLastSavedAt] = useState("");

  const pending = useRef(false);
  const savedVersion = useRef<number | null>(null);
  const latest = useRef(doc);
  latest.current = doc;

  const autoSaveTimerRef = useRef<number | null>(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const clearAutoSaveTimer = useCallback(() => {
    if (autoSaveTimerRef.current !== null) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
  }, []);

  const reportError = useCallback((error: unknown) => {
    setFailed(true);
    setMessage(error instanceof Error ? error.message : "파일 처리에 실패했습니다.");
  }, []);

  const write = useCallback(
    async (mode: "save" | "copy" | "original", supplied?: Binary, isAuto = false) => {
      if (pending.current || (!canEdit && mode !== "original")) return;
      if (mode === "save") clearAutoSaveTimer();
      pending.current = true;
      setSaving(true);
      setFailed(false);
      setMessage(
        mode === "save"
          ? isAuto
            ? "자동 저장 중..."
            : "저장 중..."
          : "다운로드 준비 중...",
      );
      const current = latest.current;
      try {
        const data =
          mode === "original"
            ? (await workspaceApi.getDocumentBytes(current.id)).buffer
            : (supplied ?? (await serialize()));
        if (!data?.byteLength) {
          throw new Error(
            mode === "original" ? "아직 저장된 원본이 없습니다." : "파일을 생성하지 못했습니다.",
          );
        }
        if (mode !== "save") {
          download(data, current.title, format.toLowerCase());
          setMessage(mode === "original" ? "저장된 원본 다운로드" : "현재 편집본 다운로드");
          return;
        }
        const outBytes = data instanceof Uint8Array ? data : new Uint8Array(data);
        const { document } = await workspaceApi.saveDocumentBytes(
          current.id,
          outBytes,
          {
            expectedEtag: current.remote_etag,
            note: isAuto ? `BetterOffice ${format} 자동 저장` : `BetterOffice ${format} 저장`,
          },
        );
        // CORE-03: 버전 히스토리 복원용 로컬 스냅샷 저장
        void saveRevisionSnapshot({
          docId: document.id,
          version: document.version,
          fileSize: outBytes.byteLength,
          note: isAuto ? `${format} 자동 저장` : `${format} 수동 저장`,
          createdAt: document.updated_at,
          encoding: "base64",
          content: encodeBytesToBase64(outBytes),
        }).catch(() => {});
        // Acknowledging our own write must not remount the editor or discard later edits.
        savedVersion.current = document.version;
        latest.current = document;
        onUpdated(document);
        setDirty(false);
        const nowLabel = new Date().toLocaleTimeString("ko-KR");
        setLastSavedAt(nowLabel);
        setMessage(`${isAuto ? "자동 저장 완료" : "저장 완료"} (v${document.version} · ${nowLabel})`);
      } catch (error) {
        reportError(error);
      } finally {
        pending.current = false;
        setSaving(false);
      }
    },
    [canEdit, clearAutoSaveTimer, format, onUpdated, reportError, serialize, workspaceApi],
  );

  const markDirty = useCallback(() => {
    if (!canEdit) return;
    setDirty(true);
    setFailed(false);
    setMessage("변경 사항 있음");
    if (!autoSaveEnabled) return;
    clearAutoSaveTimer();
    const delay = optionsRef.current.autoSaveDelayMs ?? 8000;
    autoSaveTimerRef.current = window.setTimeout(() => {
      autoSaveTimerRef.current = null;
      void write("save", undefined, true);
    }, delay);
  }, [autoSaveEnabled, canEdit, clearAutoSaveTimer, write]);

  useEffect(() => {
    if (!autoSaveEnabled) {
      clearAutoSaveTimer();
    } else if (dirty && canEdit && !pending.current) {
      const delay = optionsRef.current.autoSaveDelayMs ?? 8000;
      clearAutoSaveTimer();
      autoSaveTimerRef.current = window.setTimeout(() => {
        autoSaveTimerRef.current = null;
        void write("save", undefined, true);
      }, delay);
    }
    return clearAutoSaveTimer;
  }, [autoSaveEnabled, canEdit, clearAutoSaveTimer, dirty, write]);

  // CORE-02: 표준 키보드 단축키 (Ctrl/Cmd + S / P / F / H) 통일
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === "s") {
        e.preventDefault();
        if (canEdit) void write("save");
      } else if (key === "p" && optionsRef.current.onPrint) {
        e.preventDefault();
        optionsRef.current.onPrint();
      } else if (key === "f" && optionsRef.current.onFind) {
        e.preventDefault();
        optionsRef.current.onFind();
      } else if (key === "h" && optionsRef.current.onReplace) {
        e.preventDefault();
        optionsRef.current.onReplace();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [canEdit, write]);

  return {
    message,
    setMessage,
    failed,
    setFailed,
    saving,
    dirty,
    markDirty,
    autoSaveEnabled,
    setAutoSaveEnabled,
    lastSavedAt,
    savedVersion,
    write,
    reportError,
  };
}
