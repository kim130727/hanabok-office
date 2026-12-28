/**
 * 메모리 전용 가상 오피스 워크스페이스 어댑터 (데모·테스트 전용).
 * 실제 API, DB, 쿠키, 운영 데이터를 사용하지 않으며 새로고침 시 초기화된다.
 * contracts/v1/demo.ts의 createOfficeDemo와 동일한 ETag 기반 버전 충돌(409 CONFLICT) 규칙을 적용한다.
 */
import type {
  DepartmentMembershipInfo,
  DocumentSubmissionItem,
  DocumentTemplateItem,
  OfficeDocType,
  OfficeDocumentDetail,
  OfficeDocumentItem,
  TemplateSchemaJson,
} from "../../src/types/office";
import {
  buildBoundOfficeBinary,
  prepareTemplateBindings,
} from "../../src/adapters/office/templateBinder";
import type {
  OfficeTemplatesPort,
  OfficeWorkspacePort,
} from "../../src/adapters/office/storage";
import { createOfficeDemo } from "./demo";
import type { OfficeFilePort } from "../../src/contracts/ports";

import { createAuthorizedWorkspace, type OfficeAccessTransaction } from "../../src/serverAccess";

export type DemoRole = "editor" | "viewer" | "admin";

export interface DemoUserProfile {
  role: DemoRole;
  id: number;
  username: string;
  display_name: string;
  label: string;
  canEdit: boolean;
  canManageTemplates: boolean;
}

export const DEMO_USERS: Record<DemoRole, DemoUserProfile> = {
  editor: {
    role: "editor",
    id: 101,
    username: "demo_editor",
    display_name: "김은혜 (편집자)",
    label: "편집자",
    canEdit: true,
    canManageTemplates: false,
  },
  viewer: {
    role: "viewer",
    id: 102,
    username: "demo_viewer",
    display_name: "이열람 (읽기 전용)",
    label: "열람자(읽기 전용)",
    canEdit: false,
    canManageTemplates: false,
  },
  admin: {
    role: "admin",
    id: 103,
    username: "demo_admin",
    display_name: "박관리 (템플릿 관리자)",
    label: "관리자",
    canEdit: true,
    canManageTemplates: true,
  },
};

export const DEMO_DEPARTMENTS: DepartmentMembershipInfo[] = [
  {
    department_id: 1,
    department__name: "교육부 (가상)",
    department__code: "EDU",
    role: "STAFF",
    is_primary: true,
  },
  {
    department_id: 2,
    department__name: "예배위원회 (가상)",
    department__code: "WORSHIP",
    role: "MEMBER",
    is_primary: false,
  },
];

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

function documentScope(visibility = "PRIVATE", departmentId?: number | null) {
  const source = DEMO_DEPARTMENTS.find(d => d.department_id === departmentId);
  return {
    visibility: visibility as OfficeDocumentItem["visibility"],
    visibility_label: visibility === "DEPARTMENT" ? "부서 문서" : visibility === "OFFICIAL" ? "공식 문서" : "개인 문서",
    department: source ? {id:source.department_id, name:source.department__name, code:source.department__code} : null,
  };
}

interface StoredDoc {
  meta: OfficeDocumentItem;
  port: OfficeFilePort;
  textContent: string | null;
}

export interface MockOfficeInstance {
  getPort(role: DemoRole): ReturnType<typeof createAuthorizedWorkspace> & OfficeTemplatesPort;
  /** 외부 편집자가 문서를 먼저 저장한 상황을 재현해 다음 저장에서 409 CONFLICT를 유도한다. */
  simulateExternalConflict(docId: number): Promise<OfficeDocumentItem | null>;
  listAllDocIds(): number[];
}

export function createMockOfficeInstance(): MockOfficeInstance {
  let nextDocId = 10;
  let nextTemplateId = 10;
  let nextVersionId = 100;
  let nextSubmissionId = 10;

  const docs = new Map<number, StoredDoc>();
  const now = new Date().toISOString();

  function addInitialDoc(
    id: number,
    title: string,
    docType: OfficeDocType,
    initialBytes: Uint8Array,
    textContent: string | null = null,
    metadataJson?: OfficeDocumentItem["metadata_json"],
  ) {
    const port = createOfficeDemo(initialBytes);
    const meta: OfficeDocumentItem = {
      id,
      title,
      doc_type: docType,
      doc_type_label: docType,
      mime_type: DOC_TYPE_MIME[docType],
      visibility: "DEPARTMENT",
      visibility_label: "부서 문서",
      created_by: { id: 101, username: "demo_editor", display_name: "김은혜 (편집자)" },
      department: { id: 1, name: "교육부 (가상)", code: "EDU" },
      storage_provider: "MEMORY_DEMO",
      storage_folder_id: null,
      file_size: initialBytes.byteLength,
      content_sha256: "",
      remote_etag: "1",
      sync_status: "SYNCED",
      version: 1,
      is_starred: id === 1,
      approval_document_id: null,
      metadata_json: metadataJson,
      last_opened_at: null,
      created_at: now,
      updated_at: now,
    };
    docs.set(id, { meta, port, textContent });
  }

  // 빈 바이너리를 넣으면 각 BetterOffice/rhwp 패널이 유효한 초기 문서를 자동 생성한다.
  addInitialDoc(1, "2026년 교육부 수련회 계획서 (샘플)", "DOCX", new Uint8Array(0));
  addInitialDoc(2, "2026년 상반기 부서 예산 집행표 (샘플)", "XLSX", new Uint8Array(0));
  addInitialDoc(3, "주일 예배 및 사역 안내 슬라이드 (샘플)", "PPTX", new Uint8Array(0));
  addInitialDoc(4, "공식 행사 기안서 (한글 누름틀 샘플)", "HWPX", new Uint8Array(0), null, {
    field_bindings: {
      행사명: "2026년 여름 청소년 수련회",
      일자: "2026-07-24",
      금액: "1,500,000원",
    },
  });
  const sampleMd = `# 주간 사역 공지 (가상 데모)\n\n> 이 문서는 브라우저 메모리에서만 동작하며 새로고침하면 초기화됩니다.\n\n- **DOCX / XLSX / PPTX**: BetterOffice WASM 편집기 및 리본 명령\n- **HWP / HWPX**: @rhwp/editor WASM 편집기 및 누름틀 바인딩\n- **HTML / Markdown**: DOMPurify XSS 정제 및 모바일(390px) 미리보기\n`;
  addInitialDoc(5, "주간 사역 공지 (Markdown 샘플)", "MD", new TextEncoder().encode(sampleMd), sampleMd);

  const sampleHtml = `<section style="background:#eef2ff;border-radius:12px;padding:16px;margin-bottom:16px;">
  <div style="font-size:12px;color:#4338ca;font-weight:700;">가상 교회 주일예배 전자주보</div>
  <h1 style="font-size:22px;font-weight:800;margin:6px 0;color:#0f172a;">은혜 위에 은혜 (요 1:16)</h1>
  <p style="font-size:13px;color:#475569;margin:0;">설교: 가상 담임목사 · 본문: 요한복음 1:14-18</p>
</section>`;
  addInitialDoc(6, "주일 전자주보 (HTML 샘플)", "HTML", new TextEncoder().encode(sampleHtml), sampleHtml);

  const templates: DocumentTemplateItem[] = [
    {
      id: 1,
      name: "행사 계획서 (DOCX Content Control)",
      slug: "event-plan-docx",
      category: "EVENT",
      category_label: "행사/보고",
      doc_type: "DOCX",
      description: "입력값을 DOCX Content Control 표로 합성하여 워드 편집기로 바로 엽니다.",
      visibility: "OFFICIAL",
      requires_approval: true,
      department: { id: 1, name: "교육부 (가상)" },
      version_count: 1,
      updated_at: now,
      latest_version: {
        id: 11,
        version_number: 1,
        source_file_id: "",
        source_file_name: "event-plan.docx",
        is_published: true,
        created_at: now,
        schema_json: {
          type: "object",
          required: ["event_name", "event_date"],
          properties: {
            event_name: { type: "string", title: "행사명", default: "여름 성경학교" },
            event_date: { type: "string", format: "date", title: "행사 일자", default: "2026-07-18" },
            participant_count: { type: "integer", title: "예상 인원", default: 45, minimum: 1 },
            amount_krw: {
              type: "integer",
              title: "예산(원)",
              default: 800000,
              minimum: 0,
              "x-widget": "currency",
            },
            summary: {
              type: "string",
              title: "주요 내용",
              "x-widget": "textarea",
              default: "교육부 여름 성경학교 진행 계획 및 예산 내역",
            },
          },
        },
        bindings_json: {
          event_name: { target: "cc_event_name", kind: "docx_content_control" },
          event_date: { target: "cc_event_date", kind: "docx_content_control" },
          participant_count: { target: "cc_participants", kind: "docx_content_control" },
          amount_krw: { target: "cc_budget", kind: "docx_content_control", format: "currency_krw" },
          summary: { target: "cc_summary", kind: "docx_content_control" },
        },
      },
    },
    {
      id: 2,
      name: "부서 예산 신청서 (XLSX Named Range)",
      slug: "budget-request-xlsx",
      category: "FINANCE",
      category_label: "재정/결의",
      doc_type: "XLSX",
      description: "입력값을 ExcelJS Named Range가 포함된 XLSX 파일로 합성합니다.",
      visibility: "OFFICIAL",
      requires_approval: true,
      department: { id: 1, name: "교육부 (가상)" },
      version_count: 1,
      updated_at: now,
      latest_version: {
        id: 12,
        version_number: 1,
        source_file_id: "",
        source_file_name: "budget-request.xlsx",
        is_published: true,
        created_at: now,
        schema_json: {
          type: "object",
          required: ["item_name", "amount_krw"],
          properties: {
            item_name: { type: "string", title: "지출 항목", default: "교재 및 문구 구입" },
            event_date: { type: "string", format: "date", title: "집행 예정일", default: "2026-06-15" },
            amount_krw: {
              type: "integer",
              title: "신청 금액(원)",
              default: 300000,
              minimum: 0,
              "x-widget": "currency",
            },
          },
        },
        bindings_json: {
          item_name: { target: "ItemName", kind: "xlsx_named_range" },
          event_date: { target: "PlannedDate", kind: "xlsx_named_range" },
          amount_krw: { target: "BudgetTotal", kind: "xlsx_named_range", format: "currency_krw" },
        },
      },
    },
  ];

  const submissions: DocumentSubmissionItem[] = [];

  const owners = new Map<number, number>();
  const trash = new Set<number>();
  let transactionQueue = Promise.resolve();
  function getPort(role: DemoRole) {
    const actor = DEMO_USERS[role];
    const workspace = rawPort(role);
    const tx: OfficeAccessTransaction = {
      workspace,
      async member(userId) {
        const person = Object.values(DEMO_USERS).find(user => user.id === userId);
        return person ? {userId, organizationId:1, active:true, role:person.role,
          permissionVersion:1, departments:DEMO_DEPARTMENTS.map(d => d.department_id)} : null;
      },
      async access(id) {
        const meta = docs.get(id)?.meta;
        return meta ? {id, organizationId:1, authorId:meta.created_by.id,
          ownerId:owners.get(id) ?? meta.created_by.id, departmentId:meta.department?.id ?? null,
          visibility:meta.visibility, trashed:trash.has(id)} : null;
      },
      async transfer(id, next) { owners.set(id, next); },
      async approve(id) { docs.get(id)!.meta.approval_document_id = id; },
      async setTrashed(id, value) {
        if (value) trash.add(id);
        else trash.delete(id);
      },
    };
    const guarded = createAuthorizedWorkspace({userId:actor.id, organizationId:1, permissionVersion:1}, run => {
      const result = transactionQueue.then(() => run(tx));
      transactionQueue = result.then(() => {}, () => {});
      return result;
    });
    return {...workspace, ...guarded};
  }

  function rawPort(role: DemoRole): OfficeWorkspacePort & OfficeTemplatesPort {
    const actor = DEMO_USERS[role];

    return {
      async listDocuments(params = {}) {
        let items = Array.from(docs.values()).map((d) => structuredClone(d.meta));
        if (params.doc_type) {
          const allowed = new Set(params.doc_type.split(",").map((s) => s.trim().toUpperCase()));
          items = items.filter((d) => allowed.has(d.doc_type));
        }
        if (params.q) {
          const q = params.q.toLowerCase();
          items = items.filter((d) => d.title.toLowerCase().includes(q));
        }
        items.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
        return { documents: items };
      },

      async createDocument(payload) {
        if (!actor.canEdit) {
          throw new Error("읽기 전용 역할에서는 새 문서를 생성할 수 없습니다.");
        }
        const id = ++nextDocId;
        const docType = (payload.doc_type.toUpperCase() as OfficeDocType) || "DOCX";
        const isText = ["HTML", "MD", "TXT"].includes(docType);
        const textContent = isText ? payload.content ?? "" : null;
        const bytes = isText ? new TextEncoder().encode(textContent ?? "") : new Uint8Array(0);
        const port = createOfficeDemo(bytes);
        const ts = new Date().toISOString();
        const meta: OfficeDocumentItem = {
          id,
          title: payload.title.trim(),
          doc_type: docType,
          doc_type_label: docType,
          mime_type: DOC_TYPE_MIME[docType] || "application/octet-stream",
          ...documentScope(payload.visibility, payload.department_id),
          created_by: {
            id: actor.id,
            username: actor.username,
            display_name: actor.display_name,
          },
          storage_provider: "MEMORY_DEMO",
          storage_folder_id: null,
          file_size: bytes.byteLength,
          content_sha256: "",
          remote_etag: "1",
          sync_status: "SYNCED",
          version: 1,
          is_starred: false,
          approval_document_id: null,
          last_opened_at: ts,
          created_at: ts,
          updated_at: ts,
        };
        docs.set(id, { meta, port, textContent });
        return { document: structuredClone(meta) };
      },

      async getDocument(id) {
        const entry = docs.get(id);
        if (!entry) throw Object.assign(new Error(`문서(${id})를 찾을 수 없습니다.`), {status:404});
        const detail: OfficeDocumentDetail = {
          document: structuredClone(entry.meta),
          can_edit: actor.canEdit,
          text_content: entry.textContent,
          revisions: [
            {
              version_number: entry.meta.version,
              content_sha256: entry.meta.content_sha256,
              file_size: entry.meta.file_size,
              note: "현재 버전",
              created_at: entry.meta.updated_at,
            },
          ],
        };
        return detail;
      },

      async updateDocument(id, payload) {
        if (!actor.canEdit && payload.is_starred === undefined) {
          throw new Error("읽기 전용 역할에서는 문서를 수정할 수 없습니다.");
        }
        const entry = docs.get(id);
        if (!entry) throw Object.assign(new Error(`문서(${id})를 찾을 수 없습니다.`), {status:404});
        if (payload.content !== undefined) {
          const bytes = new TextEncoder().encode(payload.content);
          try {
            const saved = await entry.port.save(bytes, payload.expected_etag ?? entry.meta.remote_etag);
            entry.textContent = payload.content;
            entry.meta = {
              ...entry.meta,
              version: saved.version,
              remote_etag: saved.etag,
              content_sha256: saved.sha256 ?? "",
              file_size: bytes.byteLength,
              updated_at: new Date().toISOString(),
            };
          } catch (err) {
            if (err instanceof Error && err.message.startsWith("CONFLICT")) {
              throw new Error(
                "버전 충돌(409 CONFLICT): 다른 사용자가 먼저 저장했습니다. 편집본을 보관한 뒤 상단 새로고침으로 최신본을 확인하세요.",
              );
            }
            throw err;
          }
        }
        if (payload.title !== undefined) {
          entry.meta = { ...entry.meta, title: payload.title, updated_at: new Date().toISOString() };
        }
        if (payload.is_starred !== undefined) {
          entry.meta = { ...entry.meta, is_starred: payload.is_starred };
        }
        return { document: structuredClone(entry.meta) };
      },

      async deleteDocument(id) {
        if (!actor.canEdit) {
          throw new Error("읽기 전용 역할에서는 문서를 삭제할 수 없습니다.");
        }
        owners.delete(id);
        trash.delete(id);
        docs.delete(id);
        return { ok: true };
      },

      async uploadDocument(payload) {
        const name = payload.file.name || "untitled.docx";
        const dot = name.lastIndexOf(".");
        const ext = dot >= 0 ? name.slice(dot).toLowerCase() : "";
        const docType = EXT_TO_DOC_TYPE[ext];
        if (!docType) {
          throw new Error(`지원하지 않는 파일 확장자입니다: ${ext || "(없음)"}`);
        }
        const bytes = new Uint8Array(await payload.file.arrayBuffer());
        const id = ++nextDocId;
        const isText = ["HTML", "MD", "TXT"].includes(docType);
        const textContent = isText ? new TextDecoder().decode(bytes) : null;
        const port = createOfficeDemo(bytes);
        const ts = new Date().toISOString();
        const title = payload.title?.trim() || (dot > 0 ? name.slice(0, dot) : name);
        const meta: OfficeDocumentItem = {
          id,
          title,
          doc_type: docType,
          doc_type_label: docType,
          mime_type: DOC_TYPE_MIME[docType],
          ...documentScope(payload.visibility, payload.department_id),
          created_by: {
            id: actor.id,
            username: actor.username,
            display_name: actor.display_name,
          },
          storage_provider: "LOCAL_FILE_DEMO",
          storage_folder_id: null,
          file_size: bytes.byteLength,
          content_sha256: "",
          remote_etag: "1",
          sync_status: "SYNCED",
          version: 1,
          is_starred: false,
          approval_document_id: null,
          last_opened_at: ts,
          created_at: ts,
          updated_at: ts,
        };
        docs.set(id, { meta, port, textContent });
        return { document: structuredClone(meta) };
      },

      async getDocumentBytes(id) {
        const entry = docs.get(id);
        if (!entry) throw Object.assign(new Error(`문서(${id})를 찾을 수 없습니다.`), {status:404});
        return { ...await entry.port.read(), title: entry.meta.title };
      },

      async saveDocumentBytes(id, bytes, options = {}) {
        if (!actor.canEdit) {
          throw new Error("읽기 전용 역할에서는 저장할 수 없습니다.");
        }
        const entry = docs.get(id);
        if (!entry) throw Object.assign(new Error(`문서(${id})를 찾을 수 없습니다.`), {status:404});
        try {
          if (options.expectedTitle !== undefined && entry.meta.title !== options.expectedTitle)
            throw Object.assign(new Error("문서 이름이 변경되었습니다."), {status:409, code:"RENAMED"});
          const saved = await entry.port.save(bytes, options.expectedEtag ?? entry.meta.remote_etag);
          entry.meta = {
            ...entry.meta,
            version: saved.version,
            remote_etag: saved.etag,
            file_size: bytes.byteLength,
            content_sha256: saved.sha256 ?? "",
            updated_at: new Date().toISOString(),
          };
          return { document: structuredClone(entry.meta) };
        } catch (err) {
          if (err instanceof Error && err.message.startsWith("CONFLICT")) {
            throw new Error(
              "버전 충돌(409 CONFLICT): 다른 사용자가 문서를 먼저 저장했습니다. 현재 편집본을 사본으로 다운로드한 뒤 최신본을 다시 불러오세요.",
            );
          }
          throw err;
        }
      },

      async getOnlyOfficeConfig() {
        return { configured: false, detail: "독립 데모에서는 내장 WASM 편집기를 사용합니다." };
      },

      async listTemplates() {
        return { can_manage: actor.canManageTemplates, templates: [...templates] };
      },

      async createTemplate(payload: {
        name: string;
        slug: string;
        category: string;
        doc_type: string;
        description: string;
        requires_approval: boolean;
        schema_json: TemplateSchemaJson;
        bindings_json: Record<string, { target: string; kind: string; format?: string }>;
      }) {
        if (!actor.canManageTemplates) {
          throw new Error("템플릿 등록 권한이 없습니다. 상단에서 '관리자' 역할로 전환하세요.");
        }
        const id = ++nextTemplateId;
        const versionId = ++nextVersionId;
        const ts = new Date().toISOString();
        const tpl: DocumentTemplateItem = {
          id,
          name: payload.name,
          slug: payload.slug,
          category: payload.category,
          category_label: payload.category,
          doc_type: payload.doc_type as OfficeDocType,
          description: payload.description,
          visibility: "OFFICIAL",
          requires_approval: payload.requires_approval,
          department: null,
          version_count: 1,
          updated_at: ts,
          latest_version: {
            id: versionId,
            version_number: 1,
            source_file_id: "",
            source_file_name: `${payload.slug}.${payload.doc_type.toLowerCase()}`,
            schema_json: payload.schema_json,
            bindings_json: payload.bindings_json,
            is_published: true,
            created_at: ts,
          },
        };
        templates.unshift(tpl);
        return { template: tpl };
      },

      async listSubmissions() {
        return { submissions: structuredClone(submissions.filter(item => {
          const id = item.office_document_id;
          return !id || (docs.has(id) && !trash.has(id));
        })) };
      },

      async createSubmission(payload) {
        if (!actor.canEdit) throw new Error("읽기 전용 계정입니다.");
        const tpl = templates.find((t) => t.latest_version?.id === payload.template_version_id);
        if (!tpl || !tpl.latest_version) {
          throw new Error("선택한 템플릿 버전을 찾을 수 없습니다.");
        }
        const title =
          payload.title?.trim() ||
          String(
            Object.values(payload.data_json).find((v) => typeof v === "string" && v.trim()) ||
              `${tpl.name} 작성본`,
          );
        const prepared=prepareTemplateBindings({docType:tpl.doc_type,schemaJson:tpl.latest_version.schema_json,
          bindingsJson:tpl.latest_version.bindings_json,dataJson:payload.data_json});
        const bindings=Object.fromEntries(prepared.report.map(row=>[row.target,row.formattedValue]));
        payload={...payload,data_json:prepared.values};
        let createdDoc: OfficeDocumentItem | null = null;

        if (payload.create_office_document !== false) {
          const built = await buildBoundOfficeBinary({
            docType: tpl.doc_type,
            templateName: tpl.name,
            documentTitle: title,
            churchName: "가상 교회 (하나복 데모)",
            schemaJson: tpl.latest_version.schema_json,
            bindingsJson: tpl.latest_version.bindings_json,
            dataJson: payload.data_json,
          });
          const id = ++nextDocId;
          const bytes = built.bytes ?? new TextEncoder().encode(built.textContent ?? "");
          const port = createOfficeDemo(bytes);
          const ts = new Date().toISOString();
          const meta: OfficeDocumentItem = {
            id,
            title,
            doc_type: tpl.doc_type,
            doc_type_label: tpl.doc_type,
            mime_type: DOC_TYPE_MIME[tpl.doc_type],
            visibility: "DEPARTMENT",
            visibility_label: "부서 문서",
            created_by: {
              id: actor.id,
              username: actor.username,
              display_name: actor.display_name,
            },
            department: { id: 1, name: "교육부 (가상)", code: "EDU" },
            storage_provider: "MEMORY_DEMO",
            storage_folder_id: null,
            file_size: bytes.byteLength,
            content_sha256: "",
            remote_etag: "1",
            sync_status: "SYNCED",
            version: 1,
            is_starred: false,
            approval_document_id: null,
            metadata_json: {
              template_id: tpl.id,
              template_version_id: tpl.latest_version.id,
              field_bindings: bindings,
            },
            last_opened_at: ts,
            created_at: ts,
            updated_at: ts,
          };
          docs.set(id, { meta, port, textContent: built.textContent ?? null });
          createdDoc = structuredClone(meta);
        }

        const sub: DocumentSubmissionItem = {
          id: ++nextSubmissionId,
          title,
          status: "DRAFT",
          status_label: "임시저장",
          template_id: tpl.id,
          template_name: tpl.name,
          template_slug: tpl.slug,
          template_version_id: tpl.latest_version.id,
          template_version_number: tpl.latest_version.version_number,
          doc_type: tpl.doc_type,
          requires_approval: tpl.requires_approval,
          created_by: {
            id: actor.id,
            username: actor.username,
            display_name: actor.display_name,
          },
          department: { id: 1, name: "교육부 (가상)" },
          data_json: payload.data_json,
          event_date: typeof payload.data_json.event_date === "string" ? payload.data_json.event_date : null,
          amount_krw: typeof payload.data_json.amount_krw === "number" ? payload.data_json.amount_krw : null,
          participant_count:
            typeof payload.data_json.participant_count === "number"
              ? payload.data_json.participant_count
              : null,
          office_document_id: createdDoc?.id ?? null,
          approval_document_id: null,
          field_bindings: bindings,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        submissions.unshift(sub);
        return { submission: sub, office_document: createdDoc };
      },
    };
  }

  async function simulateExternalConflict(docId: number): Promise<OfficeDocumentItem | null> {
    const entry = docs.get(docId);
    if (!entry) return null;
    const { buffer, etag } = await entry.port.read();
    const saved = await entry.port.save(new Uint8Array(buffer), etag);
    entry.meta = {
      ...entry.meta,
      version: saved.version,
      remote_etag: saved.etag,
      content_sha256: saved.sha256 ?? "",
      updated_at: new Date().toISOString(),
    };
    return structuredClone(entry.meta);
  }

  return {
    getPort,
    simulateExternalConflict,
    listAllDocIds: () => Array.from(docs.keys()),
  };
}
