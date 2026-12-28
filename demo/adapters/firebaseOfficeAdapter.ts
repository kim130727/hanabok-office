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
import { fileSha256 } from "../../src/adapters/office/saveIntegrity";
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
/** Spark 무료 요금제 테스트용 문서당 최대 원본 용량 (기본 5 MiB) */
export const DEFAULT_MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
/** 문서당 최대 청크 개수 (기본 10개) */
export const DEFAULT_MAX_CHUNKS_PER_DOCUMENT = 10;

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
  /** 문서당 최대 원본 바이트 크기 (기본: 5 MiB) */
  maxDocumentBytes?: number;
  /** 문서당 최대 청크 개수 (기본: 10) */
  maxChunksPerDocument?: number;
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
  updateTime?: string;
  name?: string;
  fields?: Record<string, FirestoreValue>;
}

interface StoredMetaRecord {
  updateTime: string;
  marker: string;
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
    ...(doc.department ? { department_id: { integerValue: String(doc.department.id) } } : {}),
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
    content_sha256: { stringValue: doc.content_sha256 },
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

function departmentFor(id?: number | null) {
  return id ? { id, name: "부서", code: "" } : null;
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
    department: departmentFor(intField(f, "department_id")),
    storage_provider: "FIRESTORE",
    storage_folder_id: null,
    file_size: intField(f, "file_size", 0),
    content_sha256: strField(f, "content_sha256"),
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
    updateTime: raw.updateTime ?? "",
    marker: strField(f, "commit_marker"),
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
      `${action} 권한이 없습니다 (${status}). Firebase 콘솔의 Firestore 규칙(firestore.rules)이 게시되었는지 확인해 주세요.`,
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
  const maxDocumentBytes = config.maxDocumentBytes ?? DEFAULT_MAX_DOCUMENT_BYTES;
  const maxChunksPerDocument = config.maxChunksPerDocument ?? DEFAULT_MAX_CHUNKS_PER_DOCUMENT;

  const assertWithinSizeLimit = (byteLength: number): void => {
    if (byteLength > maxDocumentBytes) {
      const limitMb = (maxDocumentBytes / (1024 * 1024)).toFixed(1);
      throw new FirebaseOfficeError(
        `문서 용량 한도(${limitMb} MB)를 초과했습니다. (현재 ${(byteLength / (1024 * 1024)).toFixed(2)} MB)`,
        413,
        "PAYLOAD_TOO_LARGE",
      );
    }
  };
  const actor = config.actor ?? {
    id: 1,
    username: "firebase_preview",
    display_name: "프리뷰 사용자",
  };
  const canEdit = config.canEdit ?? true;
  function requireEditor() {
    if (!canEdit) throw new FirebaseOfficeError("읽기 전용 계정입니다.", 403, "FORBIDDEN");
  }
  const ownerUid = config.ownerUid?.trim() || actor.username;
  const draftStore = config.draftStore ?? createIndexedDbDraftStore(
    "hanabok_office_drafts_" + JSON.stringify([config.projectId, ownerUid]),
  );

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
    if (config.getIdToken && !token?.trim()) throw new FirebaseOfficeError("로그인이 필요합니다.", 401, "UNAUTHENTICATED");
    if (token) headers.Authorization = `Bearer ${token}`;
    return headers;
  };

  const docUrl = (id: number): string =>
    withApiKey(`${firestoreBase}/${encodeURIComponent(collection)}/${id}`);

  const chunkUrl = (docId: number, index: number): string =>
    withApiKey(`${firestoreBase}/${encodeURIComponent(collection)}/${docId}/chunks/${index}`);

  const encoder = new TextEncoder();
  // Legacy documents have no marker or digest; their first body save upgrades both.
  const fileBytes = (body: FirestoreDocumentBodyJson) =>
    body.encoding === "utf8" ? encoder.encode(body.content) : base64ToBytes(body.content);
  const invalid = (code: string) => new FirebaseOfficeError("저장된 문서의 무결성을 확인할 수 없습니다. " + code, 422, code);
  const conflict = () => new FirebaseOfficeError("다른 곳에서 수정된 문서입니다. 최신 버전을 확인하세요.", 409, "CONFLICT");
  const resource = (id: number) => "projects/" + config.projectId + "/databases/(default)/documents/" + collection + "/" + id;

  const readBodyJson = async (record: StoredMetaRecord): Promise<FirestoreDocumentBodyJson | null> => {
    if (!Number.isSafeInteger(record.chunkCount) || record.chunkCount < 0 || record.chunkCount > maxChunksPerDocument)
      throw invalid("CHUNK_COUNT");
    if (record.item.content_sha256 && !record.marker) throw invalid("COMMIT_MARKER");
    if (record.marker && record.marker !== [record.item.version, record.chunkCount, record.item.content_sha256].join(":"))
      throw invalid("COMMIT_MARKER");
    if (record.chunkCount === 0) {
      if (record.marker) throw invalid("CHUNK_MISSING");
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
        if (res.status === 404) throw invalid("CHUNK_MISSING");
        throw buildAuthErrorHint(res.status, `Firestore 본문 청크(${i + 1}/${record.chunkCount}) 조회`);
      }
      const raw = (await res.json()) as FirestoreDocument;
      const data = strField(raw.fields, "data");
      if (!data) throw invalid("CHUNK_MISSING");
      if (intField(raw.fields, "index", -1) !== i) throw invalid("CHUNK_ORDER");
      if (intField(raw.fields, "version", -1) !== record.item.version) throw invalid("CHUNK_VERSION");
      const bytes = encoder.encode(data);
      if (bytes.length !== intField(raw.fields, "byte_length", -1)) throw invalid("CHUNK_LENGTH");
      if (record.marker && await fileSha256(bytes) !== strField(raw.fields, "sha256")) throw invalid("CHUNK_HASH");
      parts.push(data);
    }

    const joined = parts.join("");
    if (encoder.encode(joined).length !== record.payloadBytes) throw invalid("PAYLOAD_LENGTH");
    let body: FirestoreDocumentBodyJson;
    try {
      body = JSON.parse(joined);
    } catch {
      throw new FirebaseOfficeError("Firestore 문서 본문 JSON 파싱에 실패했습니다.", 500, "INVALID_JSON");
    }
    if (!body || body.schema_version !== 1 || body.doc_type !== record.item.doc_type ||
        body.encoding !== record.payloadEncoding || typeof body.content !== "string") throw invalid("INVALID_BODY");
    const bytes = fileBytes(body);
    if (bytes.length !== body.byte_length || bytes.length !== record.item.file_size) throw invalid("FILE_LENGTH");
    if (record.marker && await fileSha256(bytes) !== record.item.content_sha256) throw invalid("FILE_HASH");
    return body;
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

  // All chunks, obsolete chunk deletes and the version marker share one atomic commit.
  // A stale reader cannot overwrite the winner, even after the initial ETag check.
  const commit = async (writes: object[]) => {
    const res = await fetchFn(withApiKey(firestoreBase + ":commit"), {
      method: "POST",
      headers: { ...(await authHeaders()), "Content-Type": "application/json" },
      body: JSON.stringify({ writes }),
    });
    if (!res.ok) {
      const detail = await res.json().catch(() => null);
      if (res.status === 409 || res.status === 412 || detail?.error?.status === "FAILED_PRECONDITION") throw conflict();
      throw buildAuthErrorHint(res.status, "Firestore 원자적 저장");
    }
  };

  function condition(record?: StoredMetaRecord) {
    if (!record) return { exists: false };
    if (!record.updateTime) throw invalid("MISSING_UPDATE_TIME");
    if (!Number.isSafeInteger(record.chunkCount) || record.chunkCount < 0 || record.chunkCount > maxChunksPerDocument)
      throw invalid("CHUNK_COUNT");
    return { updateTime: record.updateTime };
  }

  const writeRecord = async (item: OfficeDocumentItem, previous?: StoredMetaRecord, body?: FirestoreDocumentBodyJson) => {
    const currentDocument = condition(previous);
    const name = resource(item.id);
    const owner = previous?.ownerUid || ownerUid;
    const writes: object[] = [];
    let chunkCount = previous?.chunkCount ?? 0;
    let payloadBytes = previous?.payloadBytes ?? 0;
    let marker = previous?.marker ?? "";
    if (body) {
      const json = JSON.stringify(body);
      const chunks = splitUtf8ByMaxBytes(json, maxChunkBytes);
      if (chunks.length > maxChunksPerDocument)
        throw new FirebaseOfficeError("문서 분할 청크 한도를 초과했습니다.", 413, "PAYLOAD_TOO_LARGE");
      chunkCount = chunks.length;
      payloadBytes = encoder.encode(json).length;
      const bytes = fileBytes(body);
      if (bytes.length !== item.file_size) throw invalid("FILE_LENGTH");
      item = { ...item, content_sha256: await fileSha256(bytes) };
      marker = [item.version, chunkCount, item.content_sha256].join(":");
      for (const [i, data] of chunks.entries()) {
        const chunk = encoder.encode(data);
        writes.push({ update: { name: name + "/chunks/" + i, fields: {
          index: { integerValue: String(i) }, version: { integerValue: String(item.version) },
          data: { stringValue: data }, byte_length: { integerValue: String(chunk.length) },
          sha256: { stringValue: await fileSha256(chunk) }, owner_uid: { stringValue: owner },
          updated_at: { stringValue: item.updated_at },
        } } });
      }
      for (let i = chunkCount; i < (previous?.chunkCount ?? 0); i++)
        writes.push({ delete: name + "/chunks/" + i });
    }
    const fields = encodeMetaFields(item, {
      ownerUid: owner, chunkCount, payloadBytes, payloadEncoding: body?.encoding ?? previous?.payloadEncoding ?? "base64",
    });
    if (marker) fields.commit_marker = { stringValue: marker };
    if (!body && previous?.legacyInlineText != null) fields.text_content = { stringValue: previous.legacyInlineText };
    writes.push({ update: { name, fields }, currentDocument });
    await commit(writes);
    if (body) {
      const stored = await fetchMetaRecord(item.id);
      if (stored.marker !== marker || stored.item.remote_etag !== item.remote_etag) throw conflict();
      await readBodyJson(stored);
    }
    return item;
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

  const markDraftSyncedSafe = async (docId: number, etag: string, content: string): Promise<void> => {
    try {
      await draftStore.markSynced(docId, etag, content);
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
      const base = firestoreBase + "/" + encodeURIComponent(collection) + "?pageSize=200";
      const pages = new Set<string>();
      let token = "";
      let docs: OfficeDocumentItem[] = [];
      do {
        const url = withApiKey(base + (token ? "&pageToken=" + encodeURIComponent(token) : ""));
        const res = await fetchFn(url, { method:"GET", headers:await authHeaders() });
        if (!res.ok) throw buildAuthErrorHint(res.status, "Firestore 문서 목록 조회");
        const data = (await res.json()) as {documents?:FirestoreDocument[]; nextPageToken?:string};
        for (const record of data.documents ?? []) docs.push(decodeMetaDocument(record).item);
        token = data.nextPageToken ?? "";
        if (token && pages.has(token)) throw new Error("문서 목록의 페이지가 반복되었습니다.");
        if (token) pages.add(token);
      } while (token);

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
      requireEditor();
      const docType = (payload.doc_type.toUpperCase() as OfficeDocType) || "DOCX";
      const id = Date.now();
      const now = new Date().toISOString();
      const isText = isTextDocType(docType);
      const textContent = isText ? (payload.content ?? "") : "";
      const bytes = isText ? new TextEncoder().encode(textContent) : new Uint8Array(0);
      assertWithinSizeLimit(bytes.byteLength);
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
        department: departmentFor(payload.department_id),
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

      const saved = await writeRecord(item, undefined, bodyJson);
      await markDraftSyncedSafe(id, saved.remote_etag, bodyJson.content);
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
      requireEditor();
      const record = await fetchMetaRecord(id);
      const current = record.item;
      if (record.marker && payload.expected_etag === "v" + (current.version - 1) &&
          payload.content !== undefined && (payload.title === undefined || payload.title.trim() === current.title) &&
          (payload.is_starred === undefined || payload.is_starred === current.is_starred) &&
          await fileSha256(encoder.encode(payload.content)) === current.content_sha256) {
        const stored = await readBodyJson(record);
        if (stored) await markDraftSyncedSafe(id, current.remote_etag, stored.content);
        return { document: current };
      }
      assertEtag(current, payload.expected_etag);

      const docOwnerUid = record.ownerUid || ownerUid;
      const nextTitle =
        payload.title !== undefined ? payload.title.trim() || current.title : current.title;
      const hasContentChange = payload.content !== undefined;
      const nextVersion = hasContentChange ? current.version + 1 : current.version;
      const nextEtag = `v${nextVersion}`;
      const now = new Date().toISOString();

      let body: FirestoreDocumentBodyJson | undefined;
      let nextFileSize = current.file_size;
      if (hasContentChange) {
        const nextText = payload.content ?? "";
        const nextBytes = new TextEncoder().encode(nextText);
        assertWithinSizeLimit(nextBytes.byteLength);
        nextFileSize = nextBytes.byteLength;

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

        body = {
          schema_version: 1,
          doc_type: current.doc_type,
          mime_type: current.mime_type,
          encoding: "utf8",
          byte_length: nextFileSize,
          content: nextText,
        };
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
      const saved = await writeRecord(updated, record, body);

      if (body) {
        await markDraftSyncedSafe(id, saved.remote_etag, body.content);
      }
      return { document: saved };
    },

    async deleteDocument(id) {
      requireEditor();
      const record = await fetchMetaRecord(id).catch(error => {
        if (error instanceof FirebaseOfficeError && error.status === 404) return null;
        throw error;
      });
      if (!record) {
        await draftStore.deleteDraft(id).catch(() => {});
        notifyDraftChange();
        return { ok: true };
      }
      const currentDocument = condition(record);
      const name = resource(id);
      await commit([
        ...Array.from({ length: record.chunkCount }, (_, i) => ({ delete: name + "/chunks/" + i })),
        { delete: name, currentDocument },
      ]);
      await draftStore.deleteDraft(id).catch(() => {});
      notifyDraftChange();
      return { ok: true };
    },

    async uploadDocument(payload) {
      requireEditor();
      const docType = inferDocType(payload.file.name);
      const id = Date.now();
      const now = new Date().toISOString();
      const bytes = new Uint8Array(await payload.file.arrayBuffer());
      assertWithinSizeLimit(bytes.byteLength);
      const mimeType = payload.file.type || DOC_TYPE_MIME[docType] || "application/octet-stream";
      const isText = isTextDocType(docType);
      const encoding: "utf8" | "base64" = isText ? "utf8" : "base64";
      const content = isText ? new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes) : bytesToBase64(bytes);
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

      const item: OfficeDocumentItem = {
        id,
        title,
        doc_type: docType,
        doc_type_label: DOC_TYPE_LABELS[docType] ?? docType,
        mime_type: mimeType,
        visibility,
        visibility_label: VISIBILITY_LABELS[visibility],
        created_by: actor,
        department: departmentFor(payload.department_id),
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
      const saved = await writeRecord(item, undefined, bodyJson);
      await markDraftSyncedSafe(id, saved.remote_etag, bodyJson.content);
      return { document: saved };
    },

    async getDocumentBytes(id) {
      const record = await fetchMetaRecord(id);
      const body = await readBodyJson(record);
      if (!body) {
        return { buffer: new ArrayBuffer(0), etag: record.item.remote_etag, title: record.item.title };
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
      return { buffer: copy.buffer, etag: record.item.remote_etag, title: record.item.title };
    },

    async saveDocumentBytes(id, bytes, options = {}) {
      requireEditor();
      assertWithinSizeLimit(bytes.byteLength);
      bytes = new Uint8Array(bytes);
      const record = await fetchMetaRecord(id);
      const current = record.item;
      if (options.expectedTitle !== undefined && options.expectedTitle !== current.title)
        throw new FirebaseOfficeError("문서 이름이 변경되었습니다.", 409, "RENAMED");
      if (record.marker && options.expectedEtag === "v" + (current.version - 1) &&
          await fileSha256(bytes) === current.content_sha256) {
        const stored = await readBodyJson(record);
        if (stored) await markDraftSyncedSafe(id, current.remote_etag, stored.content);
        return { document: current };
      }
      assertEtag(current, options.expectedEtag);

      const docOwnerUid = record.ownerUid || ownerUid;
      const isText = isTextDocType(current.doc_type);
      const encoding: "utf8" | "base64" = isText ? "utf8" : "base64";
      const content = isText ? new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes) : bytesToBase64(bytes);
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

      const updated: OfficeDocumentItem = {
        ...current,
        version: nextVersion,
        remote_etag: `v${nextVersion}`,
        file_size: bytes.byteLength,
        updated_at: now,
      };
      const saved = await writeRecord(updated, record, bodyJson);
      await markDraftSyncedSafe(id, saved.remote_etag, bodyJson.content);
      return { document: saved };
    },

    async syncLocalDraft(docId: number) {
      requireEditor();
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
