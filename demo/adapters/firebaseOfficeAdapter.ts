/**
 * Firebase(Firestore + Cloud Storage) REST 기반 OfficeWorkspacePort 어댑터 (데모/프리뷰 전용).
 *
 * 설계 경계:
 * - demo/ 하위에서만 사용되며 @hanabok/office npm 배포 산출물(dist/)에는 포함되지 않는다.
 * - 추가 npm 의존성 없이 표준 fetch로 Firestore REST API / Firebase Storage REST API를 호출한다.
 * - saenuree3 통합 시에는 이 어댑터 대신 src/adapters/office/hostHttpAdapter.ts의
 *   createHostOfficeAdapter로 교체하기만 하면 된다.
 */
import type { OfficeWorkspacePort } from "../../src/adapters/office/storage";
import type {
  OfficeDocType,
  OfficeDocumentDetail,
  OfficeDocumentItem,
  OnlyOfficeConfigResponse,
} from "../../src/types/office";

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

export interface FirebaseOfficeConfig {
  projectId: string;
  storageBucket: string;
  apiKey?: string;
  /** Firestore 컬렉션 및 Storage 경로 접두사 (기본: "hanabok_office") */
  collectionPrefix?: string;
  /** Firebase Auth 연동 시 ID 토큰 반환 콜백 (선택) */
  getIdToken?: () => Promise<string | null>;
  /** 테스트용 fetch 주입 (선택) */
  fetchImpl?: typeof fetch;
  /** 작성자 표시 정보 (선택) */
  actor?: { id: number; username: string; display_name: string };
  /** 편집 가능 여부 (기본: true) */
  canEdit?: boolean;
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

type FirestoreValue =
  | { stringValue: string }
  | { integerValue: string }
  | { booleanValue: boolean }
  | { nullValue: null };

interface FirestoreDocument {
  name?: string;
  fields?: Record<string, FirestoreValue>;
}

function encodeFields(doc: OfficeDocumentItem, textContent: string | null): Record<string, FirestoreValue> {
  return {
    id: { integerValue: String(doc.id) },
    title: { stringValue: doc.title },
    doc_type: { stringValue: doc.doc_type },
    mime_type: { stringValue: doc.mime_type },
    visibility: { stringValue: doc.visibility },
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
    text_content: textContent !== null ? { stringValue: textContent } : { nullValue: null },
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

function decodeDocument(raw: FirestoreDocument): {
  item: OfficeDocumentItem;
  textContent: string | null;
} {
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
    storage_provider: "FIREBASE",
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
  const textContent =
    f.text_content && "stringValue" in f.text_content ? f.text_content.stringValue : null;
  return { item, textContent };
}

/**
 * Vite 환경 변수(VITE_FIREBASE_*)에서 Firebase 설정을 읽는다.
 * 필수 값(projectId, storageBucket)이 없으면 null을 반환해 기본 메모리 데모로 폴백한다.
 */
export function readFirebaseConfigFromEnv(
  env: Record<string, string | undefined>,
): FirebaseOfficeConfig | null {
  const projectId = env.VITE_FIREBASE_PROJECT_ID?.trim();
  const storageBucket = env.VITE_FIREBASE_STORAGE_BUCKET?.trim();
  if (!projectId || !storageBucket) return null;
  return {
    projectId,
    storageBucket,
    apiKey: env.VITE_FIREBASE_API_KEY?.trim() || undefined,
    collectionPrefix: env.VITE_FIREBASE_COLLECTION_PREFIX?.trim() || "hanabok_office",
  };
}

export function createFirebaseOfficeAdapter(config: FirebaseOfficeConfig): OfficeWorkspacePort {
  const fetchFn = config.fetchImpl ?? fetch;
  const prefix = config.collectionPrefix ?? "hanabok_office";
  const collection = `${prefix}_documents`;
  const firestoreBase = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(config.projectId)}/databases/(default)/documents`;
  const storageBase = `https://firebasestorage.googleapis.com/v0/b/${encodeURIComponent(config.storageBucket)}/o`;
  const actor = config.actor ?? {
    id: 1,
    username: "firebase_preview",
    display_name: "프리뷰 사용자",
  };
  const canEdit = config.canEdit ?? true;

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

  const storageObjectPath = (id: number): string => `${prefix}/documents/${id}.bin`;

  const uploadBinary = async (id: number, bytes: Uint8Array, mimeType: string): Promise<void> => {
    const url = withApiKey(
      `${storageBase}?uploadType=media&name=${encodeURIComponent(storageObjectPath(id))}`,
    );
    const headers = await authHeaders();
    const res = await fetchFn(url, {
      method: "POST",
      headers: { ...headers, "Content-Type": mimeType || "application/octet-stream" },
      body: bytes.slice(),
    });
    if (!res.ok) {
      throw new FirebaseOfficeError(`Firebase Storage 업로드 실패 (${res.status})`, res.status);
    }
  };

  const downloadBinary = async (id: number): Promise<ArrayBuffer> => {
    const url = withApiKey(
      `${storageBase}/${encodeURIComponent(storageObjectPath(id))}?alt=media`,
    );
    const headers = await authHeaders();
    const res = await fetchFn(url, { method: "GET", headers });
    if (res.status === 404) {
      return new ArrayBuffer(0);
    }
    if (!res.ok) {
      throw new FirebaseOfficeError(`Firebase Storage 다운로드 실패 (${res.status})`, res.status);
    }
    return res.arrayBuffer();
  };

  const fetchDocRecord = async (id: number): Promise<{
    item: OfficeDocumentItem;
    textContent: string | null;
  }> => {
    const res = await fetchFn(docUrl(id), {
      method: "GET",
      headers: await authHeaders(),
    });
    if (!res.ok) {
      throw new FirebaseOfficeError(`Firebase 문서를 불러올 수 없습니다 (${res.status})`, res.status);
    }
    const raw = (await res.json()) as FirestoreDocument;
    return decodeDocument(raw);
  };

  const writeDocRecord = async (
    item: OfficeDocumentItem,
    textContent: string | null,
  ): Promise<OfficeDocumentItem> => {
    const headers = await authHeaders();
    const res = await fetchFn(docUrl(item.id), {
      method: "PATCH",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ fields: encodeFields(item, textContent) }),
    });
    if (!res.ok) {
      throw new FirebaseOfficeError(`Firebase 문서 메타데이터 저장 실패 (${res.status})`, res.status);
    }
    const raw = (await res.json()) as FirestoreDocument;
    return decodeDocument(raw).item;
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

  return {
    async listDocuments(params = {}) {
      const url = withApiKey(`${firestoreBase}/${encodeURIComponent(collection)}?pageSize=200`);
      const res = await fetchFn(url, { method: "GET", headers: await authHeaders() });
      if (!res.ok) {
        throw new FirebaseOfficeError(`Firebase 문서 목록 조회 실패 (${res.status})`, res.status);
      }
      const data = (await res.json()) as { documents?: FirestoreDocument[] };
      let docs = (data.documents ?? []).map((d) => decodeDocument(d).item);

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
      const textContent = isTextDocType(docType) ? (payload.content ?? "") : null;
      const bytes = textContent !== null ? new TextEncoder().encode(textContent) : new Uint8Array(0);
      const mimeType = DOC_TYPE_MIME[docType] ?? "application/octet-stream";

      const visibility = normalizeVisibility(payload.visibility);
      const item: OfficeDocumentItem = {
        id,
        title: payload.title.trim() || "새 문서",
        doc_type: docType,
        doc_type_label: DOC_TYPE_LABELS[docType] ?? docType,
        mime_type: mimeType,
        visibility,
        visibility_label: VISIBILITY_LABELS[visibility],
        created_by: actor,
        department: null,
        storage_provider: "FIREBASE",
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

      if (bytes.byteLength > 0) {
        await uploadBinary(id, bytes, mimeType);
      }
      const saved = await writeDocRecord(item, textContent);
      return { document: saved };
    },

    async getDocument(id) {
      const { item, textContent } = await fetchDocRecord(id);
      const detail: OfficeDocumentDetail = {
        document: item,
        can_edit: canEdit,
        text_content: textContent,
        revisions: [
          {
            version_number: item.version,
            file_size: item.file_size,
            content_sha256: item.content_sha256,
            note: "Firebase 최신 버전",
            created_at: item.updated_at,
          },
        ],
      };
      return detail;
    },

    async updateDocument(id, payload) {
      const { item: current, textContent: currentText } = await fetchDocRecord(id);
      assertEtag(current, payload.expected_etag);

      const nextText = payload.content !== undefined ? payload.content : currentText;
      const nextVersion = payload.content !== undefined ? current.version + 1 : current.version;
      const nextEtag = `v${nextVersion}`;
      const nextBytes =
        payload.content !== undefined ? new TextEncoder().encode(payload.content) : null;

      if (nextBytes) {
        await uploadBinary(id, nextBytes, current.mime_type);
      }

      const updated: OfficeDocumentItem = {
        ...current,
        title: payload.title !== undefined ? payload.title.trim() || current.title : current.title,
        is_starred: payload.is_starred !== undefined ? payload.is_starred : current.is_starred,
        version: nextVersion,
        remote_etag: nextEtag,
        file_size: nextBytes ? nextBytes.byteLength : current.file_size,
        updated_at: new Date().toISOString(),
      };
      const saved = await writeDocRecord(updated, nextText);
      return { document: saved };
    },

    async deleteDocument(id) {
      const headers = await authHeaders();
      const res = await fetchFn(docUrl(id), { method: "DELETE", headers });
      if (!res.ok && res.status !== 404) {
        throw new FirebaseOfficeError(`Firebase 문서 삭제 실패 (${res.status})`, res.status);
      }
      // Storage 바이너리도 정리 시도 (없으면 무시)
      const storageUrl = withApiKey(
        `${storageBase}/${encodeURIComponent(storageObjectPath(id))}`,
      );
      await fetchFn(storageUrl, { method: "DELETE", headers }).catch(() => {});
      return { ok: true };
    },

    async uploadDocument(payload) {
      const docType = inferDocType(payload.file.name);
      const id = Date.now();
      const now = new Date().toISOString();
      const bytes = new Uint8Array(await payload.file.arrayBuffer());
      const mimeType = payload.file.type || DOC_TYPE_MIME[docType] || "application/octet-stream";
      const textContent = isTextDocType(docType) ? new TextDecoder().decode(bytes) : null;
      const defaultTitle = payload.file.name.replace(/\.[^.]+$/, "") || payload.file.name;

      await uploadBinary(id, bytes, mimeType);
      const visibility = normalizeVisibility(payload.visibility);
      const item: OfficeDocumentItem = {
        id,
        title: payload.title?.trim() || defaultTitle,
        doc_type: docType,
        doc_type_label: DOC_TYPE_LABELS[docType] ?? docType,
        mime_type: mimeType,
        visibility,
        visibility_label: VISIBILITY_LABELS[visibility],
        created_by: actor,
        department: null,
        storage_provider: "FIREBASE",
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
      const saved = await writeDocRecord(item, textContent);
      return { document: saved };
    },

    async getDocumentBytes(id) {
      const [{ item }, buffer] = await Promise.all([fetchDocRecord(id), downloadBinary(id)]);
      return { buffer, etag: item.remote_etag };
    },

    async saveDocumentBytes(id, bytes, options = {}) {
      const { item: current, textContent } = await fetchDocRecord(id);
      assertEtag(current, options.expectedEtag);

      await uploadBinary(id, bytes, current.mime_type);
      const nextVersion = current.version + 1;
      const updated: OfficeDocumentItem = {
        ...current,
        version: nextVersion,
        remote_etag: `v${nextVersion}`,
        file_size: bytes.byteLength,
        updated_at: new Date().toISOString(),
      };
      const nextText = isTextDocType(current.doc_type)
        ? new TextDecoder().decode(bytes)
        : textContent;
      const saved = await writeDocRecord(updated, nextText);
      return { document: saved };
    },

    async getOnlyOfficeConfig(): Promise<OnlyOfficeConfigResponse> {
      return { configured: false };
    },
  };
}
