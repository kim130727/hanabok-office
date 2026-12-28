import { freezeApproval, type OfficeApprovalPort, type ApprovalRecord } from "../../src/adapters/office/approval";
import type { OfficeWorkspacePort } from "../../src/adapters/office/storage";

export function createDemoApprovals(api:OfficeWorkspacePort,autoApprove=false):OfficeApprovalPort {
  const records=new Map<number,ApprovalRecord>();
  let sequence=0;
  return {
    simulation:true,
    async get(id) {
      await api.getDocument(id);
      return structuredClone(records.get(id)??null);
    },
    async submit(copy) {
      const {document}=await api.getDocument(copy.documentId);
      const current=await freezeApproval(api,document);
      if(current.etag!==copy.etag || current.version!==copy.version || current.title!==copy.title ||
        current.sha256!==copy.sha256 || records.has(document.id)) throw new Error("저장본 또는 결재 상태가 변경되었습니다.");
      records.set(document.id,{...current,id:String(++sequence),status:autoApprove?"approved":"pending",canCancel:!autoApprove});
    },
    async cancel(id,approvalId) {
      const detail=await api.getDocument(id);
      const record=records.get(id);
      if(!detail.can_edit || record?.id!==approvalId || !record.canCancel || record.status!=="pending")
        throw new Error("취소할 수 없는 결재입니다.");
      records.delete(id);
    },
  };
}
