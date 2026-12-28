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
import { createIndexedDbDraftStore } from "./adapters/indexedDbDraftStore";

function DemoApp() {
  const firebaseConfig = useMemo(() => readFirebaseConfigFromEnv(import.meta.env), []);
  const isFirebaseMode = Boolean(firebaseConfig);

  const draftStore = useMemo(
    () =>
      createIndexedDbDraftStore(
        firebaseConfig ? `hanabok_office_drafts_${firebaseConfig.projectId}` : "hanabok_office_drafts_demo",
      ),
    [firebaseConfig],
  );

  const role = new URLSearchParams(window.location.search).get("readonly") === "1" ? "viewer" : "editor";
  const actor = DEMO_USERS[role];
  const mockApi = useMemo(() => {
    const instance = createMockOfficeInstance();
    const port = instance.getPort(role);
    // Opt-in race simulation for the in-memory demo only.
    const race = new URLSearchParams(window.location.search).get("simulateConflict");
    if (role === "editor" && race) {
      const save = port.saveDocumentBytes.bind(port);
      port.saveDocumentBytes = async (id, bytes, options) => {
        port.saveDocumentBytes = save;
        if (race === "change") await instance.simulateExternalConflict(id);
        if (race === "delete") await port.deleteDocument(id);
        if (race === "rename") await port.updateDocument(id, {title:"변경된 이름"});
        return save(id, bytes, options);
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
      draftStore,
    }) };
  }, [firebaseConfig, mockApi, actor, draftStore]);

  return (
    <div className="h-dvh w-screen flex flex-col overflow-hidden bg-[#f7f6f2]">
      <main className="flex-1 min-h-0 overflow-hidden">
        <HanabokOfficeWorkspace
          api={api}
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
