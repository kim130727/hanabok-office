/**
 * Firebase Spark 무료 요금제 전용 Firestore REST 기반 OfficeWorkspacePort 어댑터 (데모/프리뷰 전용).
 *
 * 설계 경계:
 * - Firebase Storage(Blaze 요금제 필요)를 사용하지 않는다.
 * - 문서 본문(텍스트 및 바이너리)을 JSON으로 직렬화하고, Firestore 문서당 1 MiB 제한을 고려해
 *   안전 크기(기본 700 KiB)로 분할하여 `{prefix}_documents/{id}/chunks/{index}` 하위 컬렉션에 저장한다.
 * - IndexedDB(`indexedDbDraftStore.ts`)를 활용해 저장 전후 임시 저장 및 미동기화 초안 보존을 지원한다.
 * - Firebase Authentication ID 토큰(`Authorization: Bearer ...`) 및 `owner_uid`를 포함해
 *   Firestore 보안 규칙을 준수한다.
 * - demo/ 하위에서만 사용되며 @hanabok/office npm 배포 산출물(dist/)에는 포함되지 않는다.
 */
import type { OfficeWorkspacePort } from "../../src/adapters/office/storage";
import type {
  OfficeDocType,
  OfficeDocumentDetail,
  OfficeDocumentItem,
  OnlyOfficeConfigResponse,
} from "../../src/types/office";
import {
  createIndexedDbDraftStore,
  type DraftRecord,
  type DraftStore,
} from "./indexedDbDraftStore";

/** Firestore 단일 문서 한도(1,048,576 B) 대비 메타데이터·필드 오버헤드 여유를 둔 기본 청크 크기 */
export const DEFAULT_MAX_CHUNK_BYTES = 700_000;

export class FirebaseOfficeError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "FirebaseOfficeError";
    this.status = status;
    this.code = code;
  }
}

export interface FirestoreDocumentBodyJson {
  schema_version: 1;
  doc_type: OfficeDocType;
  mime_type: string;
  encoding: "utf8" | "base64";
  byte_length: number;
  content: string;
}

export interface FirebaseOfficeConfig {
  projectId: string;
  apiKey?: string;
  /** Firestore 컬렉션 접두사 (기본: "hanabok_office") */
  collectionPrefix?: string;
  /** Firebase Auth 연동 시 ID 토큰 반환 콜백 */
  getIdToken?: () => Promise<string | null>;
  /** Firebase Auth UID (보안 규칙의 owner_uid 검증용) */
  ownerUid?: string | null;
  /** 청크 최대 UTF-8 바이트 크기 (기본: 700,000 B < 1 MiB) */
  maxChunkBytes?: number;
  /** IndexedDB 임시 저장소 주입 (생략 시 브라우저 IndexedDB 자동 사용) */
  draftStore?: DraftStore;
  /** 임시 저장 상태 변경 콜백 */
  onDraftChange?: () => void;
  /** 테스트용 fetch 주입 (선택) */
  fetchImpl?: typeof fetch;
  /** 작성자 표시 정보 (선택) */
  actor?: { id: number; username: string; display_name: string };
  /** 편집 가능 여부 (기본: true) */
  canEdit?: boolean;
}

export interface FirebaseOfficeWorkspacePort extends OfficeWorkspacePort {
  readonly draftStore: DraftStore;
  /** IndexedDB에 보관된 미동기화 초안을 Firestore로 재전송한다. */
  syncLocalDraft(docId: number): Promise<{ document: OfficeDocumentItem }>;
}

const EXT_TO_DOC_TYPE: Record<string, OfficeDocType> = {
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

const DOC_TYPE_MIME: Record<OfficeDocType, string> = {
  DOCX: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  XLSX: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  PPTX: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  HWP: "application/x-hwp",
  HWPX: "application/vnd.hancom.hwpx",
  PDF: "application/pdf",
  HTML: "text/html",
  MD: "text/markdown",
  TXT: "text/plain",
};

const DOC_TYPE_LABELS: Record<OfficeDocType, string> = {
  DOCX: "워드(DOCX)",
  XLSX: "엑셀(XLSX)",
  PPTX: "발표(PPTX)",
  HWP: "한글(HWP)",
  HWPX: "한글(HWPX)",
  PDF: "PDF",
  HTML: "HTML",
  MD: "마크다운",
  TXT: "텍스트",
};

type OfficeVisibility = OfficeDocumentItem["visibility"];

const VISIBILITY_LABELS: Record<OfficeVisibility, string> = {
  PRIVATE: "개인 문서",
  DEPARTMENT: "부서 공유",
  OFFICIAL: "공식 문서",
};

function normalizeVisibility(raw?: string): OfficeVisibility {
  if (raw === "PRIVATE" || raw === "DEPARTMENT" || raw === "OFFICIAL") return raw;
  return "OFFICIAL";
}

function isTextDocType(docType: OfficeDocType): boolean {
  return docType === "HTML" || docType === "MD" || docType === "TXT";
}

function inferDocType(filename: string): OfficeDocType {
  const dot = filename.lastIndexOf(".");
  const ext = dot >= 0 ? filename.slice(dot).toLowerCase() : "";
  return EXT_TO_DOC_TYPE[ext] ?? "TXT";
}

/** 대용량 Uint8Array도 안전하게 Base64 문자열로 변환한다. */
export function bytesToBase64(bytes: Uint8Array): string {
  if (bytes.byteLength === 0) return "";
  const CHUNK = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += CHUNK) {
    const slice = bytes.subarray(i, i + CHUNK);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

/** Base64 문자열을 Uint8Array로 복원한다. */
export function base64ToBytes(base64: string): Uint8Array {
  if (!base64) return new Uint8Array(0);
  const binary = atob(base64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

/**
 * UTF-8 바이트 길이를 기준으로 문자열을 분할한다.
 * 멀티바이트 한글 및 UTF-16 서로게이트 페어(이모지 등)가 중간에 잘리지 않도록 코드 포인트 경계를 보장한다.
 */
export function splitUtf8ByMaxBytes(text: string, maxBytes: number): string[] {
  if (maxBytes <= 0) {
    throw new Error("maxBytes는 1 이상이어야 합니다.");
  }
  if (text.length === 0) return [""];

  const encoder = new TextEncoder();
  const totalBytes = encoder.encode(text).byteLength;
  if (totalBytes <= maxBytes) return [text];

  const chunks: string[] = [];
  let start = 0;
  let currentBytes = 0;

  for (let i = 0; i < text.length; ) {
    const codePoint = text.codePointAt(i)!;
    const charLen = codePoint > 0xffff ? 2 : 1;
    const charBytes =
      codePoint <= 0x7f ? 1 : codePoint <= 0x7ff ? 2 : codePoint <= 0xffff ? 3 : 4;

    if (currentBytes + charBytes > maxBytes && i > start) {
      chunks.push(text.slice(start, i));
      start = i;
      currentBytes = 0;
    }
    currentBytes += charBytes;
    i += charLen;
  }

  if (start < text.length) {
    chunks.push(text.slice(start));
  }
  return chunks;
}

type FirestoreValue =
  | { stringValue: string }
  | { integerValue: string }
  | { booleanValue: boolean }
  | { nullValue: null };

interface FirestoreDocument {
  name?: string;
  fields?: Record<string, FirestoreValue>;
}

interface StoredMetaRecord {
  item: OfficeDocumentItem;
  ownerUid: string;
  chunkCount: number;
  payloadEncoding: "utf8" | "base64";
  payloadBytes: number;
  legacyInlineText: string | null;
}

function encodeMetaFields(
  doc: OfficeDocumentItem,
  meta: {
    ownerUid: string;
    chunkCount: number;
    payloadEncoding: "utf8" | "base64";
    payloadBytes: number;
  },
): Record<string, FirestoreValue> {
  return {
    id: { integerValue: String(doc.id) },
    title: { stringValue: doc.title },
    doc_type: { stringValue: doc.doc_type },
    mime_type: { stringValue: doc.mime_type },
    visibility: { stringValue: doc.visibility },
    owner_uid: { stringValue: meta.ownerUid },
    created_by_id: { integerValue: String(doc.created_by.id) },
    created_by_username: { stringValue: doc.created_by.username },
    created_by_display_name: { stringValue: doc.created_by.display_name },
    file_size: { integerValue: String(doc.file_size) },
    remote_etag: { stringValue: doc.remote_etag },
    version: { integerValue: String(doc.version) },
    is_starred: { booleanValue: doc.is_starred },
    created_at: { stringValue: doc.created_at },
    updated_at: { stringValue: doc.updated_at },
    last_opened_at: doc.last_opened_at ? { stringValue: doc.last_opened_at } : { nullValue: null },
    storage_mode: { stringValue: "firestore_json_chunks" },
    chunk_count: { integerValue: String(meta.chunkCount) },
    payload_encoding: { stringValue: meta.payloadEncoding },
    payload_bytes: { integerValue: String(meta.payloadBytes) },
  };
}

function strField(fields: Record<string, FirestoreValue> | undefined, key: string, fallback = ""): string {
  const v = fields?.[key];
  return v && "stringValue" in v ? v.stringValue : fallback;
}

function intField(fields: Record<string, FirestoreValue> | undefined, key: string, fallback = 0): number {
  const v = fields?.[key];
  return v && "integerValue" in v ? Number(v.integerValue) : fallback;
}

function boolField(fields: Record<string, FirestoreValue> | undefined, key: string, fallback = false): boolean {
  const v = fields?.[key];
  return v && "booleanValue" in v ? v.booleanValue : fallback;
}

function decodeMetaDocument(raw: FirestoreDocument): StoredMetaRecord {
  const f = raw.fields ?? {};
  const docType = (strField(f, "doc_type", "DOCX") as OfficeDocType) || "DOCX";
  const visibility = normalizeVisibility(strField(f, "visibility", "OFFICIAL"));
  const now = new Date().toISOString();
  const item: OfficeDocumentItem = {
    id: intField(f, "id", 0),
    title: strField(f, "title", "제목 없음"),
    doc_type: docType,
    doc_type_label: DOC_TYPE_LABELS[docType] ?? docType,
    mime_type: strField(f, "mime_type", DOC_TYPE_MIME[docType] ?? "application/octet-stream"),
    visibility,
    visibility_label: VISIBILITY_LABELS[visibility] ?? visibility,
    created_by: {
      id: intField(f, "created_by_id", 1),
      username: strField(f, "created_by_username", "firebase_user"),
      display_name: strField(f, "created_by_display_name", "프리뷰 사용자"),
    },
    department: null,
    storage_provider: "FIRESTORE",
    storage_folder_id: null,
    file_size: intField(f, "file_size", 0),
    content_sha256: "",
    remote_etag: strField(f, "remote_etag", "v1"),
    sync_status: "SYNCED",
    version: intField(f, "version", 1),
    is_starred: boolField(f, "is_starred", false),
    approval_document_id: null,
    last_opened_at: f.last_opened_at && "stringValue" in f.last_opened_at ? f.last_opened_at.stringValue : null,
    created_at: strField(f, "created_at", now),
    updated_at: strField(f, "updated_at", now),
  };

  const rawEncoding = strField(f, "payload_encoding", isTextDocType(docType) ? "utf8" : "base64");
  const legacyInlineText =
    f.text_content && "stringValue" in f.text_content ? f.text_content.stringValue : null;

  return {
    item,
    ownerUid: strField(f, "owner_uid", ""),
    chunkCount: intField(f, "chunk_count", 0),
    payloadEncoding: rawEncoding === "utf8" ? "utf8" : "base64",
    payloadBytes: intField(f, "payload_bytes", item.file_size),
    legacyInlineText,
  };
}

/**
 * Vite 환경 변수(VITE_FIREBASE_*)에서 Firebase 설정을 읽는다.
 * Spark 무료 요금제 기준: VITE_FIREBASE_PROJECT_ID만 있으면 활성화되며 Firebase Storage 버킷은 필요 없다.
 */
export function readFirebaseConfigFromEnv(
  env: Record<string, string | undefined>,
): FirebaseOfficeConfig | null {
  const projectId = env.VITE_FIREBASE_PROJECT_ID?.trim();
  if (!projectId) return null;
  return {
    projectId,
    apiKey: env.VITE_FIREBASE_API_KEY?.trim() || undefined,
    collectionPrefix: env.VITE_FIREBASE_COLLECTION_PREFIX?.trim() || "hanabok_office",
  };
}

function buildAuthErrorHint(status: number, action: string): FirebaseOfficeError {
  if (status === 401 || status === 403) {
    return new FirebaseOfficeError(
      `${action} 권한이 없습니다 (${status}). 상단에서 Firebase 로그인 후 다시 시도해 주세요.`,
      status,
      "PERMISSION_DENIED",
    );
  }
  return new FirebaseOfficeError(`${action} 실패 (${status})`, status);
}

export function createFirebaseOfficeAdapter(
  config: FirebaseOfficeConfig,
): FirebaseOfficeWorkspacePort {
  const fetchFn = config.fetchImpl ?? fetch;
  const prefix = config.collectionPrefix ?? "hanabok_office";
  const collection = `${prefix}_documents`;
  const firestoreBase = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(config.projectId)}/databases/(default)/documents`;
  const maxChunkBytes = config.maxChunkBytes ?? DEFAULT_MAX_CHUNK_BYTES;
  const draftStore = config.draftStore ?? createIndexedDbDraftStore(`hanabok_office_drafts_${config.projectId}`);
  const actor = config.actor ?? {
    id: 1,
    username: "firebase_preview",
    display_name: "프리뷰 사용자",
  };
  const canEdit = config.canEdit ?? true;
  const ownerUid = config.ownerUid?.trim() || actor.username;

  const notifyDraftChange = () => {
    config.onDraftChange?.();
  };

  const withApiKey = (url: string): string => {
    if (!config.apiKey) return url;
    const sep = url.includes("?") ? "&" : "?";
    return `${url}${sep}key=${encodeURIComponent(config.apiKey)}`;
  };

  const authHeaders = async (): Promise<Record<string, string>> => {
    const headers: Record<string, string> = {};
    const token = await config.getIdToken?.();
    if (token) headers.Authorization = `Bearer ${token}`;
    return headers;
  };

  const docUrl = (id: number): string =>
    withApiKey(`${firestoreBase}/${encodeURIComponent(collection)}/${id}`);

  const chunkUrl = (docId: number, index: number): string =>
    withApiKey(`${firestoreBase}/${encodeURIComponent(collection)}/${docId}/chunks/${index}`);

  const writeBodyChunks = async (
    docId: number,
    body: FirestoreDocumentBodyJson,
    version: number,
    prevChunkCount: number,
    docOwnerUid: string,
  ): Promise<{ chunkCount: number; payloadBytes: number }> => {
    const jsonString = JSON.stringify(body);
    const payloadBytes = new TextEncoder().encode(jsonString).byteLength;
    const chunks = splitUtf8ByMaxBytes(jsonString, maxChunkBytes);
    const headers = { ...(await authHeaders()), "Content-Type": "application/json" };
    const now = new Date().toISOString();

    for (let i = 0; i < chunks.length; i++) {
      const chunkBytes = new TextEncoder().encode(chunks[i]).byteLength;
      const fields: Record<string, FirestoreValue> = {
        index: { integerValue: String(i) },
        data: { stringValue: chunks[i] },
        byte_length: { integerValue: String(chunkBytes) },
        version: { integerValue: String(version) },
        owner_uid: { stringValue: docOwnerUid },
        updated_at: { stringValue: now },
      };
      const res = await fetchFn(chunkUrl(docId, i), {
        method: "PATCH",
        headers,
        body: JSON.stringify({ fields }),
      });
      if (!res.ok) {
        throw buildAuthErrorHint(res.status, `Firestore 본문 청크(${i + 1}/${chunks.length}) 저장`);
      }
    }

    // 이전 버전보다 청크 개수가 줄었다면 남은 구 청크를 정리한다.
    for (let i = chunks.length; i < prevChunkCount; i++) {
      await fetchFn(chunkUrl(docId, i), { method: "DELETE", headers }).catch(() => {});
    }

    return { chunkCount: chunks.length, payloadBytes };
  };

  const readBodyJson = async (record: StoredMetaRecord): Promise<FirestoreDocumentBodyJson | null> => {
    if (record.chunkCount <= 0) {
      if (record.legacyInlineText !== null) {
        const byteLength = new TextEncoder().encode(record.legacyInlineText).byteLength;
        return {
          schema_version: 1,
          doc_type: record.item.doc_type,
          mime_type: record.item.mime_type,
          encoding: "utf8",
          byte_length: byteLength,
          content: record.legacyInlineText,
        };
      }
      return null;
    }

    const headers = await authHeaders();
    const parts: string[] = [];
    for (let i = 0; i < record.chunkCount; i++) {
      const res = await fetchFn(chunkUrl(record.item.id, i), { method: "GET", headers });
      if (!res.ok) {
        throw buildAuthErrorHint(res.status, `Firestore 본문 청크(${i + 1}/${record.chunkCount}) 조회`);
      }
      const raw = (await res.json()) as FirestoreDocument;
      parts.push(strField(raw.fields, "data", ""));
    }

    const joined = parts.join("");
    if (!joined) return null;
    try {
      return JSON.parse(joined) as FirestoreDocumentBodyJson;
    } catch {
      throw new FirebaseOfficeError("Firestore 문서 본문 JSON 파싱에 실패했습니다.", 500, "INVALID_JSON");
    }
  };

  const deleteAllChunks = async (docId: number, chunkCount: number): Promise<void> => {
    if (chunkCount <= 0) return;
    const headers = await authHeaders();
    for (let i = 0; i < chunkCount; i++) {
      await fetchFn(chunkUrl(docId, i), { method: "DELETE", headers }).catch(() => {});
    }
  };

  const fetchMetaRecord = async (id: number): Promise<StoredMetaRecord> => {
    const res = await fetchFn(docUrl(id), {
      method: "GET",
      headers: await authHeaders(),
    });
    if (!res.ok) {
      throw buildAuthErrorHint(res.status, "Firestore 문서 조회");
    }
    const raw = (await res.json()) as FirestoreDocument;
    return decodeMetaDocument(raw);
  };

  const writeMetaRecord = async (
    item: OfficeDocumentItem,
    meta: {
      ownerUid: string;
      chunkCount: number;
      payloadEncoding: "utf8" | "base64";
      payloadBytes: number;
    },
  ): Promise<OfficeDocumentItem> => {
    const headers = await authHeaders();
    const res = await fetchFn(docUrl(item.id), {
      method: "PATCH",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ fields: encodeMetaFields(item, meta) }),
    });
    if (!res.ok) {
      throw buildAuthErrorHint(res.status, "Firestore 문서 메타데이터 저장");
    }
    const raw = (await res.json()) as FirestoreDocument;
    return decodeMetaDocument(raw).item;
  };

  const assertEtag = (current: OfficeDocumentItem, expectedEtag?: string): void => {
    if (expectedEtag && expectedEtag !== current.remote_etag) {
      throw new FirebaseOfficeError(
        `다른 곳에서 문서가 먼저 수정되었습니다 (현재 v${current.version}). 최신 본을 다시 불러온 뒤 저장하세요.`,
        409,
        "CONFLICT",
      );
    }
  };

  const saveDraftSafe = async (record: DraftRecord): Promise<void> => {
    try {
      await draftStore.saveDraft(record);
      notifyDraftChange();
    } catch {
      // IndexedDB 실패가 본 저장을 막지 않도록 방어
    }
  };

  const markDraftSyncedSafe = async (docId: number, etag: string): Promise<void> => {
    try {
      await draftStore.markSynced(docId, etag);
      notifyDraftChange();
    } catch {
      // ignore
    }
  };

  const cacheSyncedIfNoUnsyncedDraft = async (record: DraftRecord): Promise<void> => {
    try {
      const existing = await draftStore.getDraft(record.docId);
      if (existing && !existing.synced) return;
      await draftStore.saveDraft(record);
      notifyDraftChange();
    } catch {
      // ignore
    }
  };

  const adapter: FirebaseOfficeWorkspacePort = {
    draftStore,

    async listDocuments(params = {}) {
      const headers = { ...(await authHeaders()), "Content-Type": "application/json" };
      const runQueryUrl = withApiKey(`${firestoreBase}:runQuery`);

      const runStructuredQuery = async (
        where: Record<string, unknown>,
      ): Promise<OfficeDocumentItem[]> => {
        const res = await fetchFn(runQueryUrl, {
          method: "POST",
          headers,
          body: JSON.stringify({
            structuredQuery: {
              from: [{ collectionId: collection }],
              where,
              limit: 200,
            },
          }),
        });
        if (!res.ok) {
          throw buildAuthErrorHint(res.status, "Firestore 문서 목록 조회");
        }
        const rows = (await res.json()) as Array<{ document?: FirestoreDocument }>;
        return rows
          .filter((row): row is { document: FirestoreDocument } => Boolean(row.document?.fields))
          .map((row) => decodeMetaDocument(row.document).item);
      };

      // Firestore 보안 규칙은 필터가 아니므로, 규칙 조건과 일치하는 두 쿼리(내 문서 + 공유 문서)로 조회 후 병합한다.
      const queries: Promise<OfficeDocumentItem[]>[] = [
        runStructuredQuery({
          fieldFilter: {
            field: { fieldPath: "visibility" },
            op: "IN",
            value: {
              arrayValue: {
                values: [{ stringValue: "OFFICIAL" }, { stringValue: "DEPARTMENT" }],
              },
            },
          },
        }),
      ];
      if (ownerUid) {
        queries.push(
          runStructuredQuery({
            fieldFilter: {
              field: { fieldPath: "owner_uid" },
              op: "EQUAL",
              value: { stringValue: ownerUid },
            },
          }),
        );
      }

      const results = await Promise.all(queries);
      const merged = new Map<number, OfficeDocumentItem>();
      for (const batch of results) {
        for (const doc of batch) {
          merged.set(doc.id, doc);
        }
      }
      let docs = Array.from(merged.values());

      if (params.doc_type) {
        const types = new Set(params.doc_type.split(",").map((t) => t.trim().toUpperCase()));
        docs = docs.filter((d) => types.has(d.doc_type));
      }
      if (params.q) {
        const q = params.q.trim().toLowerCase();
        if (q) docs = docs.filter((d) => d.title.toLowerCase().includes(q));
      }
      docs.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
      return { documents: docs };
    },

    async createDocument(payload) {
      const docType = (payload.doc_type.toUpperCase() as OfficeDocType) || "DOCX";
      const id = Date.now();
      const now = new Date().toISOString();
      const isText = isTextDocType(docType);
      const textContent = isText ? (payload.content ?? "") : "";
      const bytes = isText ? new TextEncoder().encode(textContent) : new Uint8Array(0);
      const mimeType = DOC_TYPE_MIME[docType] ?? "application/octet-stream";
      const visibility = normalizeVisibility(payload.visibility);
      const title = payload.title.trim() || "새 문서";

      const encoding: "utf8" | "base64" = isText ? "utf8" : "base64";
      const bodyJson: FirestoreDocumentBodyJson = {
        schema_version: 1,
        doc_type: docType,
        mime_type: mimeType,
        encoding,
        byte_length: bytes.byteLength,
        content: isText ? textContent : "",
      };

      await saveDraftSafe({
        docId: id,
        title,
        docType,
        encoding,
        content: bodyJson.content,
        byteLength: bytes.byteLength,
        baseEtag: "v1",
        updatedAt: now,
        synced: false,
        ownerUid,
      });

      const item: OfficeDocumentItem = {
        id,
        title,
        doc_type: docType,
        doc_type_label: DOC_TYPE_LABELS[docType] ?? docType,
        mime_type: mimeType,
        visibility,
        visibility_label: VISIBILITY_LABELS[visibility],
        created_by: actor,
        department: null,
        storage_provider: "FIRESTORE",
        storage_folder_id: null,
        file_size: bytes.byteLength,
        content_sha256: "",
        remote_etag: "v1",
        sync_status: "SYNCED",
        version: 1,
        is_starred: false,
        approval_document_id: null,
        last_opened_at: now,
        created_at: now,
        updated_at: now,
      };

      let chunkCount = 0;
      let payloadBytes = 0;
      if (isText || bytes.byteLength > 0) {
        const res = await writeBodyChunks(id, bodyJson, 1, 0, ownerUid);
        chunkCount = res.chunkCount;
        payloadBytes = res.payloadBytes;
      }

      const saved = await writeMetaRecord(item, {
        ownerUid,
        chunkCount,
        payloadEncoding: encoding,
        payloadBytes,
      });
      await markDraftSyncedSafe(id, saved.remote_etag);
      return { document: saved };
    },

    async getDocument(id) {
      const record = await fetchMetaRecord(id);
      let textContent: string | null = null;

      if (isTextDocType(record.item.doc_type)) {
        const body = await readBodyJson(record);
        if (body) {
          textContent =
            body.encoding === "utf8"
              ? body.content
              : new TextDecoder().decode(base64ToBytes(body.content));
          await cacheSyncedIfNoUnsyncedDraft({
            docId: id,
            title: record.item.title,
            docType: record.item.doc_type,
            encoding: "utf8",
            content: textContent,
            byteLength: body.byte_length,
            baseEtag: record.item.remote_etag,
            updatedAt: record.item.updated_at,
            synced: true,
            ownerUid: record.ownerUid || ownerUid,
          });
        } else {
          textContent = "";
        }
      }

      const detail: OfficeDocumentDetail = {
        document: record.item,
        can_edit: canEdit,
        text_content: textContent,
        revisions: [
          {
            version_number: record.item.version,
            file_size: record.item.file_size,
            content_sha256: record.item.content_sha256,
            note: `Firestore JSON (${record.chunkCount}개 청크)`,
            created_at: record.item.updated_at,
          },
        ],
      };
      return detail;
    },

    async updateDocument(id, payload) {
      const record = await fetchMetaRecord(id);
      const current = record.item;
      assertEtag(current, payload.expected_etag);

      const docOwnerUid = record.ownerUid || ownerUid;
      const nextTitle =
        payload.title !== undefined ? payload.title.trim() || current.title : current.title;
      const hasContentChange = payload.content !== undefined;
      const nextVersion = hasContentChange ? current.version + 1 : current.version;
      const nextEtag = `v${nextVersion}`;
      const now = new Date().toISOString();

      let nextChunkCount = record.chunkCount;
      let nextPayloadBytes = record.payloadBytes;
      let nextFileSize = current.file_size;
      let nextEncoding = record.payloadEncoding;

      if (hasContentChange) {
        const nextText = payload.content ?? "";
        const nextBytes = new TextEncoder().encode(nextText);
        nextFileSize = nextBytes.byteLength;
        nextEncoding = "utf8";

        await saveDraftSafe({
          docId: id,
          title: nextTitle,
          docType: current.doc_type,
          encoding: "utf8",
          content: nextText,
          byteLength: nextFileSize,
          baseEtag: current.remote_etag,
          updatedAt: now,
          synced: false,
          ownerUid: docOwnerUid,
        });

        const bodyJson: FirestoreDocumentBodyJson = {
          schema_version: 1,
          doc_type: current.doc_type,
          mime_type: current.mime_type,
          encoding: "utf8",
          byte_length: nextFileSize,
          content: nextText,
        };
        const written = await writeBodyChunks(id, bodyJson, nextVersion, record.chunkCount, docOwnerUid);
        nextChunkCount = written.chunkCount;
        nextPayloadBytes = written.payloadBytes;
      }

      const updated: OfficeDocumentItem = {
        ...current,
        title: nextTitle,
        is_starred: payload.is_starred !== undefined ? payload.is_starred : current.is_starred,
        version: nextVersion,
        remote_etag: nextEtag,
        file_size: nextFileSize,
        updated_at: now,
      };
      const saved = await writeMetaRecord(updated, {
        ownerUid: docOwnerUid,
        chunkCount: nextChunkCount,
        payloadEncoding: nextEncoding,
        payloadBytes: nextPayloadBytes,
      });

      if (hasContentChange) {
        await markDraftSyncedSafe(id, saved.remote_etag);
      }
      return { document: saved };
    },

    async deleteDocument(id) {
      let chunkCount = 0;
      try {
        const record = await fetchMetaRecord(id);
        chunkCount = record.chunkCount;
      } catch {
        // 문서가 이미 없더라도 삭제 진행
      }

      await deleteAllChunks(id, chunkCount);

      const headers = await authHeaders();
      const res = await fetchFn(docUrl(id), { method: "DELETE", headers });
      if (!res.ok && res.status !== 404) {
        throw buildAuthErrorHint(res.status, "Firestore 문서 삭제");
      }

      await draftStore.deleteDraft(id).catch(() => {});
      notifyDraftChange();
      return { ok: true };
    },

    async uploadDocument(payload) {
      const docType = inferDocType(payload.file.name);
      const id = Date.now();
      const now = new Date().toISOString();
      const bytes = new Uint8Array(await payload.file.arrayBuffer());
      const mimeType = payload.file.type || DOC_TYPE_MIME[docType] || "application/octet-stream";
      const isText = isTextDocType(docType);
      const encoding: "utf8" | "base64" = isText ? "utf8" : "base64";
      const content = isText ? new TextDecoder().decode(bytes) : bytesToBase64(bytes);
      const defaultTitle = payload.file.name.replace(/\.[^.]+$/, "") || payload.file.name;
      const title = payload.title?.trim() || defaultTitle;
      const visibility = normalizeVisibility(payload.visibility);

      await saveDraftSafe({
        docId: id,
        title,
        docType,
        encoding,
        content,
        byteLength: bytes.byteLength,
        baseEtag: "v1",
        updatedAt: now,
        synced: false,
        ownerUid,
      });

      const bodyJson: FirestoreDocumentBodyJson = {
        schema_version: 1,
        doc_type: docType,
        mime_type: mimeType,
        encoding,
        byte_length: bytes.byteLength,
        content,
      };
      const { chunkCount, payloadBytes } = await writeBodyChunks(id, bodyJson, 1, 0, ownerUid);

      const item: OfficeDocumentItem = {
        id,
        title,
        doc_type: docType,
        doc_type_label: DOC_TYPE_LABELS[docType] ?? docType,
        mime_type: mimeType,
        visibility,
        visibility_label: VISIBILITY_LABELS[visibility],
        created_by: actor,
        department: null,
        storage_provider: "FIRESTORE",
        storage_folder_id: null,
        file_size: bytes.byteLength,
        content_sha256: "",
        remote_etag: "v1",
        sync_status: "SYNCED",
        version: 1,
        is_starred: false,
        approval_document_id: null,
        last_opened_at: now,
        created_at: now,
        updated_at: now,
      };
      const saved = await writeMetaRecord(item, {
        ownerUid,
        chunkCount,
        payloadEncoding: encoding,
        payloadBytes,
      });
      await markDraftSyncedSafe(id, saved.remote_etag);
      return { document: saved };
    },

    async getDocumentBytes(id) {
      const record = await fetchMetaRecord(id);
      const body = await readBodyJson(record);
      if (!body) {
        return { buffer: new ArrayBuffer(0), etag: record.item.remote_etag };
      }
      const bytes =
        body.encoding === "utf8"
          ? new TextEncoder().encode(body.content)
          : base64ToBytes(body.content);

      await cacheSyncedIfNoUnsyncedDraft({
        docId: id,
        title: record.item.title,
        docType: record.item.doc_type,
        encoding: body.encoding,
        content: body.content,
        byteLength: bytes.byteLength,
        baseEtag: record.item.remote_etag,
        updatedAt: record.item.updated_at,
        synced: true,
        ownerUid: record.ownerUid || ownerUid,
      });

      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      return { buffer: copy.buffer, etag: record.item.remote_etag };
    },

    async saveDocumentBytes(id, bytes, options = {}) {
      const record = await fetchMetaRecord(id);
      const current = record.item;
      assertEtag(current, options.expectedEtag);

      const docOwnerUid = record.ownerUid || ownerUid;
      const isText = isTextDocType(current.doc_type);
      const encoding: "utf8" | "base64" = isText ? "utf8" : "base64";
      const content = isText ? new TextDecoder().decode(bytes) : bytesToBase64(bytes);
      const now = new Date().toISOString();

      await saveDraftSafe({
        docId: id,
        title: current.title,
        docType: current.doc_type,
        encoding,
        content,
        byteLength: bytes.byteLength,
        baseEtag: current.remote_etag,
        updatedAt: now,
        synced: false,
        ownerUid: docOwnerUid,
      });

      const nextVersion = current.version + 1;
      const bodyJson: FirestoreDocumentBodyJson = {
        schema_version: 1,
        doc_type: current.doc_type,
        mime_type: current.mime_type,
        encoding,
        byte_length: bytes.byteLength,
        content,
      };
      const { chunkCount, payloadBytes } = await writeBodyChunks(
        id,
        bodyJson,
        nextVersion,
        record.chunkCount,
        docOwnerUid,
      );

      const updated: OfficeDocumentItem = {
        ...current,
        version: nextVersion,
        remote_etag: `v${nextVersion}`,
        file_size: bytes.byteLength,
        updated_at: now,
      };
      const saved = await writeMetaRecord(updated, {
        ownerUid: docOwnerUid,
        chunkCount,
        payloadEncoding: encoding,
        payloadBytes,
      });
      await markDraftSyncedSafe(id, saved.remote_etag);
      return { document: saved };
    },

    async syncLocalDraft(docId: number) {
      const draft = await draftStore.getDraft(docId);
      if (!draft) {
        throw new FirebaseOfficeError("임시 저장된 초안을 찾을 수 없습니다.", 404, "DRAFT_NOT_FOUND");
      }
      if (draft.encoding === "utf8") {
        return adapter.updateDocument(docId, {
          content: draft.content,
          note: "IndexedDB 임시 저장본 동기화",
        });
      }
      const bytes = base64ToBytes(draft.content);
      return adapter.saveDocumentBytes(docId, bytes, {
        note: "IndexedDB 임시 저장본 동기화",
      });
    },

    async getOnlyOfficeConfig(): Promise<OnlyOfficeConfigResponse> {
      return { configured: false };
    },
  };

  return adapter;
}
