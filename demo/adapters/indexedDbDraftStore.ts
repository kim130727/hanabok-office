/**
 * IndexedDB 기반 문서 임시 저장소 (데모/프리뷰 전용).
 *
 * - Firestore 저장 전후로 문서 본문을 브라우저 로컬 IndexedDB에 임시 저장한다.
 * - 네트워크 오류·충돌·오프라인 상황에서도 미동기화 초안(synced: false)을 보존한다.
 * - IndexedDB가 없는 환경(Node 테스트, 제한된 브라우저 모드)에서는 메모리 저장소로 자동 폴백한다.
 */
import type { OfficeDocType } from "../../src/types/office";

export interface DraftRecord {
  docId: number;
  title: string;
  docType: OfficeDocType;
  encoding: "utf8" | "base64";
  content: string;
  byteLength: number;
  baseEtag: string;
  updatedAt: string;
  synced: boolean;
  ownerUid?: string | null;
}

export interface DraftStore {
  saveDraft(record: DraftRecord): Promise<void>;
  getDraft(docId: number): Promise<DraftRecord | null>;
  listDrafts(options?: { unsyncedOnly?: boolean }): Promise<DraftRecord[]>;
  markSynced(docId: number, etag: string, expectedContent?: string): Promise<void>;
  deleteDraft(docId: number): Promise<void>;
  clearAll(): Promise<void>;
}

const DEFAULT_DB_NAME = "hanabok_office_drafts";
const STORE_NAME = "drafts";
const DB_VERSION = 1;

export function createMemoryDraftStore(): DraftStore {
  const map = new Map<number, DraftRecord>();
  return {
    async saveDraft(record) {
      map.set(record.docId, { ...record });
    },
    async getDraft(docId) {
      const found = map.get(docId);
      return found ? { ...found } : null;
    },
    async listDrafts(options = {}) {
      const all = Array.from(map.values()).map((r) => ({ ...r }));
      const filtered = options.unsyncedOnly ? all.filter((r) => !r.synced) : all;
      return filtered.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },
    async markSynced(docId, etag, expectedContent) {
      const existing = map.get(docId);
      if (existing && (expectedContent === undefined || existing.content === expectedContent)) {
        map.set(docId, {
          ...existing,
          baseEtag: etag,
          synced: true,
          updatedAt: new Date().toISOString(),
        });
      }
    },
    async deleteDraft(docId) {
      map.delete(docId);
    },
    async clearAll() {
      map.clear();
    },
  };
}

function openDraftDb(dbName: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(dbName, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: "docId" });
        store.createIndex("updatedAt", "updatedAt", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB 열기 실패"));
  });
}

function runTx<T>(
  db: IDBDatabase,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, mode);
    const store = tx.objectStore(STORE_NAME);
    const req = fn(store);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB 트랜잭션 실패"));
  });
}

export function createIndexedDbDraftStore(dbName = DEFAULT_DB_NAME): DraftStore {
  if (typeof indexedDB === "undefined") {
    return createMemoryDraftStore();
  }

  let dbPromise: Promise<IDBDatabase> | null = null;
  const fallback = createMemoryDraftStore();
  let useFallback = false;

  const getDb = async (): Promise<IDBDatabase | null> => {
    if (useFallback) return null;
    try {
      if (!dbPromise) {
        dbPromise = openDraftDb(dbName);
      }
      return await dbPromise;
    } catch {
      useFallback = true;
      return null;
    }
  };

  return {
    async saveDraft(record) {
      const db = await getDb();
      if (!db) return fallback.saveDraft(record);
      await runTx(db, "readwrite", (store) => store.put(record));
    },

    async getDraft(docId) {
      const db = await getDb();
      if (!db) return fallback.getDraft(docId);
      const res = await runTx<DraftRecord | undefined>(db, "readonly", (store) => store.get(docId));
      return res ?? null;
    },

    async listDrafts(options = {}) {
      const db = await getDb();
      if (!db) return fallback.listDrafts(options);
      const all = await runTx<DraftRecord[]>(db, "readonly", (store) => store.getAll());
      const filtered = options.unsyncedOnly ? all.filter((r) => !r.synced) : all;
      return filtered.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },

    async markSynced(docId, etag, expectedContent) {
      const db = await getDb();
      if (!db) return fallback.markSynced(docId, etag, expectedContent);
      // Compare and acknowledge in one transaction so a newer draft stays unsynced.
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error ?? new Error("초안 동기화 실패"));
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(docId);
        req.onsuccess = () => {
          const existing = req.result as DraftRecord | undefined;
          if (!existing || (expectedContent !== undefined && existing.content !== expectedContent)) return;
          store.put({ ...existing, baseEtag: etag, synced: true, updatedAt: new Date().toISOString() });
        };
      });
    },

    async deleteDraft(docId) {
      const db = await getDb();
      if (!db) return fallback.deleteDraft(docId);
      await runTx(db, "readwrite", (store) => store.delete(docId));
    },

    async clearAll() {
      const db = await getDb();
      if (!db) return fallback.clearAll();
      await runTx(db, "readwrite", (store) => store.clear());
    },
  };
}
