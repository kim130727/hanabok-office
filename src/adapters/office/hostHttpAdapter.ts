/**
 * Hanabok Office — 실제 호스트(saenuree3 Django) 연동 HTTP 어댑터
 *
 * contracts/v1/routes.json 및 docs/HANABOK_API_CONTRACTS.md 규격을 따른다.
 * 독립 데모에서는 사용하지 않으며, 통합 호스트가 세션 쿠키/CSRF와 함께 주입한다.
 */
import type { OfficeFilePort } from "../../contracts/ports";
import type {
  DocumentSubmissionItem,
  DocumentTemplateItem,
  OfficeDocumentDetail,
  OfficeDocumentItem,
  OnlyOfficeConfigResponse,
  TemplateSchemaJson,
} from "../../types/office";
import type { OfficeTemplatesPort, OfficeWorkspacePort } from "./storage";

export class OfficeHttpError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "OfficeHttpError";
    this.status = status;
    this.code = code;
  }
}

export interface HostHttpAdapterOptions {
  baseUrl?: string;
  getCsrfToken?: () => string;
  fetchImpl?: typeof fetch;
}

function readCookie(name: string): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2]) : "";
}

async function parseErrorResponse(res: Response, fallback: string): Promise<OfficeHttpError> {
  let message = `${fallback} (${res.status})`;
  let code: string | undefined;
  try {
    const contentType = res.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const body = (await res.json()) as { detail?: string; code?: string };
      if (body.detail) message = body.detail;
      if (body.code) code = body.code;
    }
  } catch {
    // HTML 오류 페이지(403 등)인 경우 기본 메시지 유지
  }
  if (res.status === 409 && !code) code = "CONFLICT";
  return new OfficeHttpError(message, res.status, code);
}

export function createHostOfficeAdapter(
  options: HostHttpAdapterOptions = {},
): OfficeWorkspacePort & OfficeTemplatesPort {
  const base = (options.baseUrl ?? "").replace(/\/$/, "");
  const doFetch = options.fetchImpl ?? fetch.bind(globalThis);
  const csrf = () => options.getCsrfToken?.() || readCookie("csrftoken");

  async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
    const method = (init.method || "GET").toUpperCase();
    const headers: Record<string, string> = {
      ...(init.headers as Record<string, string> | undefined),
    };
    if (method !== "GET" && method !== "HEAD") {
      headers["Content-Type"] = headers["Content-Type"] || "application/json";
      headers["X-CSRFToken"] = csrf();
    }

    const res = await doFetch(`${base}${path}`, {
      credentials: "include",
      ...init,
      headers,
    });
    if (!res.ok) {
      throw await parseErrorResponse(res, "요청 실패");
    }
    return (await res.json()) as T;
  }

  return {
    getDownloadUrl(id: number) {
      return `${base}/api/v1/documents/${id}/download/`;
    },

    listDocuments(params = {}) {
      const qs = new URLSearchParams();
      if (params.scope) qs.set("scope", params.scope);
      if (params.doc_type) qs.set("doc_type", params.doc_type);
      if (params.q) qs.set("q", params.q);
      const query = qs.toString();
      return requestJson<{ documents: OfficeDocumentItem[] }>(
        `/api/v1/documents/${query ? `?${query}` : ""}`,
      );
    },

    createDocument(payload) {
      return requestJson<{ document: OfficeDocumentItem }>("/api/v1/documents/", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },

    getDocument(id: number) {
      return requestJson<OfficeDocumentDetail>(`/api/v1/documents/${id}/`);
    },

    updateDocument(id: number, payload) {
      return requestJson<{ document: OfficeDocumentItem }>(`/api/v1/documents/${id}/`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
    },

    deleteDocument(id: number) {
      return requestJson<{ ok: boolean }>(`/api/v1/documents/${id}/`, {
        method: "DELETE",
      });
    },

    async uploadDocument(payload) {
      const form = new FormData();
      form.append("file", payload.file);
      if (payload.title) form.append("title", payload.title);
      if (payload.visibility) form.append("visibility", payload.visibility);
      if (payload.department_id) form.append("department_id", String(payload.department_id));

      const res = await doFetch(`${base}/api/v1/documents/upload/`, {
        method: "POST",
        credentials: "include",
        headers: { "X-CSRFToken": csrf() },
        body: form,
      });
      if (!res.ok) throw await parseErrorResponse(res, "업로드 실패");
      return (await res.json()) as { document: OfficeDocumentItem };
    },

    async getDocumentBytes(id: number) {
      const res = await doFetch(`${base}/api/v1/documents/${id}/content/`, {
        credentials: "include",
      });
      if (!res.ok) throw await parseErrorResponse(res, "문서 바이너리 로드 실패");
      return {
        buffer: await res.arrayBuffer(),
        etag: res.headers.get("ETag") || "",
      };
    },

    async saveDocumentBytes(id: number, bytes: Uint8Array, saveOptions = {}) {
      const headers: Record<string, string> = {
        "Content-Type": "application/octet-stream",
        "X-CSRFToken": csrf(),
      };
      if (saveOptions.expectedEtag) headers["X-Expected-ETag"] = saveOptions.expectedEtag;
      if (saveOptions.note) headers["X-Save-Note"] = encodeURIComponent(saveOptions.note);

      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      const res = await doFetch(`${base}/api/v1/documents/${id}/content/`, {
        method: "PUT",
        credentials: "include",
        headers,
        body: new Blob([copy], { type: "application/octet-stream" }),
      });
      if (!res.ok) throw await parseErrorResponse(res, "저장 실패");
      return (await res.json()) as { document: OfficeDocumentItem };
    },

    getOnlyOfficeConfig(id: number) {
      return requestJson<OnlyOfficeConfigResponse>(`/api/v1/documents/${id}/onlyoffice/config/`);
    },

    listTemplates() {
      return requestJson<{ can_manage: boolean; templates: DocumentTemplateItem[] }>(
        "/api/v1/templates/",
      );
    },

    createTemplate(payload: {
      name: string;
      slug: string;
      category: string;
      doc_type: string;
      description: string;
      requires_approval: boolean;
      schema_json: TemplateSchemaJson;
      bindings_json: Record<string, { target: string; kind: string; format?: string }>;
    }) {
      return requestJson<{ template: DocumentTemplateItem }>("/api/v1/templates/", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },

    listSubmissions(params = {}) {
      const qs = new URLSearchParams();
      if (params.template_id) qs.set("template_id", String(params.template_id));
      if (params.q) qs.set("q", params.q);
      const query = qs.toString();
      return requestJson<{ submissions: DocumentSubmissionItem[] }>(
        `/api/v1/submissions/${query ? `?${query}` : ""}`,
      );
    },

    createSubmission(payload) {
      return requestJson<{
        submission: DocumentSubmissionItem;
        office_document: OfficeDocumentItem | null;
      }>("/api/v1/submissions/", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    },
  };
}

/**
 * 호스트 문서 ID 하나를 contracts/v1 OfficeFilePort 인터페이스로 감싼다.
 */
export function createHostOfficeFilePort(
  adapter: Pick<OfficeWorkspacePort, "getDocumentBytes" | "saveDocumentBytes">,
  docId: number,
  note = "Hanabok Office 저장",
): OfficeFilePort {
  return {
    read() {
      return adapter.getDocumentBytes(docId);
    },
    async save(bytes: Uint8Array, expectedEtag: string) {
      const { document } = await adapter.saveDocumentBytes(docId, bytes, {
        expectedEtag,
        note,
      });
      return { version: document.version, etag: document.remote_etag };
    },
  };
}
