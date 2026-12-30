import { compareOfficeEdits } from "../src/adapters/office/concurrentEdits";
import { createDemoApprovals } from "./adapters/demoApprovals";
import { StrictMode, useMemo } from "react";
import { createRoot } from "react-dom/client";
import "./demo.css";
import { HanabokOfficeWorkspace } from "../src/components/HanabokOfficeWorkspace";
import {
  DEMO_DEPARTMENTS,
  DEMO_USERS,
  createMockOfficeInstance,
} from "./adapters/mockOfficeWorkspace";
import {
  createFirebaseOfficeAdapter,
  readFirebaseConfigFromEnv,
} from "./adapters/firebaseOfficeAdapter";

window.addEventListener("vite:preloadError", (event) => {
  event.preventDefault();
  const key = "hanabok:chunk-reload";
  const now = Date.now();
  try {
    const last = Number(sessionStorage.getItem(key) || "0");
    if (now - last > 15_000) {
      sessionStorage.setItem(key, String(now));
      window.location.reload();
    }
  } catch {
    window.location.reload();
  }
});

function DemoApp() {
  const firebaseConfig = useMemo(() => readFirebaseConfigFromEnv(import.meta.env), []);
  const isFirebaseMode = Boolean(firebaseConfig);

  const role = new URLSearchParams(window.location.search).get("readonly") === "1" ? "viewer" : "editor";
  const actor = DEMO_USERS[role];
  const mockApi = useMemo(() => {
    const instance = createMockOfficeInstance();
    const port = instance.getPort(role);
    if (new URLSearchParams(location.search).get("simulatePresence") === "1") {
      port.collaboration = {
        subscribe(documentId, receive) {
          const member = {userId:"sample", name:"참가자", idleMs:0};
          receive({documentId, version:1, sequence:1, participants:[
            {...member, sessionId:"one", role:"editor", selection:"A1:B3"},
            {...member, sessionId:"two", role:"viewer", selection:null},
          ]});
          return () => {};
        },
      };
    }
    // Opt-in race simulation for the in-memory demo only.
    const race = new URLSearchParams(window.location.search).get("simulateConflict");
    if (role === "editor" && race) {
      const save = port.saveDocumentBytes.bind(port);
      port.saveDocumentBytes = async (id, bytes, options) => {
        port.saveDocumentBytes = save;
        if (race === "change") await instance.simulateExternalConflict(id);
        if (race === "delete") await port.deleteDocument(id);
        if (race === "rename") await port.updateDocument(id, {title:"변경된 이름"});
        try {
          return await save(id, bytes, options);
        } catch (error) {
          if (race === "change" && new URLSearchParams(location.search).get("simulateEdits") === "cell"
            && error instanceof Error) {
            const base = {documentId:String(id), base:"1"};
            const cell = {kind:"cell", sheetId:"budget", address:"A1"} as const;
            Object.assign(error, {editDetail:compareOfficeEdits(
              {...base, edit:{...cell, value:1}}, {...base, edit:{...cell, value:2}},
            )});
          }
          throw error;
        }
      };
    }
    return port;
  }, [role]);
  const api = useMemo(() => {
    const recoveryScope = JSON.stringify(["demo", firebaseConfig?.projectId ?? "local", actor.username]);
    if (!firebaseConfig) return Object.assign(mockApi, {recoveryScope});
    return { recoveryScope, ...createFirebaseOfficeAdapter({
      ...firebaseConfig,
      actor: {
        id: actor.id,
        username: actor.username,
        display_name: actor.display_name,
      },
      canEdit: actor.canEdit,
    }) };
  }, [firebaseConfig, mockApi, actor]);

  const approvals=useMemo(()=>isFirebaseMode ? undefined : createDemoApprovals(mockApi,
    new URLSearchParams(location.search).get("simulateApproval")==="approved"),[isFirebaseMode,mockApi]);

  return (
    <div className="h-dvh w-screen flex flex-col overflow-hidden bg-[#f7f6f2]">
      <main className="flex-1 min-h-0 overflow-hidden">
        <HanabokOfficeWorkspace
          api={api} approvalPort={approvals}
          templatesApi={!isFirebaseMode && actor.canEdit ? mockApi : undefined}
          libraryReadOnly={!actor.canEdit}
          fullScreen
          host={{
            church: {
              id: 0,
              name: isFirebaseMode ? "하나님나라복음 DNA NETWORK" : "하나복오피스",
              slug: isFirebaseMode ? "hanabok" : "demo",
            },
            user: { id: actor.id, display_name: actor.display_name },
          }}
          departments={DEMO_DEPARTMENTS}
        />
      </main>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <DemoApp />
  </StrictMode>,
);
