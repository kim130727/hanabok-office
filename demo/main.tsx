import { StrictMode, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { Cloud, RotateCcw, ShieldAlert, UserCheck } from "lucide-react";
import "./demo.css";
import { HanabokOfficeWorkspace } from "../src/components/HanabokOfficeWorkspace";
import {
  DEMO_DEPARTMENTS,
  DEMO_USERS,
  createMockOfficeInstance,
  type DemoRole,
} from "./adapters/mockOfficeWorkspace";
import {
  createFirebaseOfficeAdapter,
  readFirebaseConfigFromEnv,
} from "./adapters/firebaseOfficeAdapter";

function DemoApp() {
  const firebaseConfig = useMemo(() => readFirebaseConfigFromEnv(import.meta.env), []);
  const isFirebaseMode = Boolean(firebaseConfig);

  // 역할을 바꾸어도 같은 데모 인스턴스를 유지하며, 초기화 버튼만 새 인스턴스를 만든다.
  const [instanceKey, setInstanceKey] = useState(1);
  const [instance, setInstance] = useState(() => createMockOfficeInstance());
  const [role, setRole] = useState<DemoRole>("editor");
  const [notice, setNotice] = useState("");

  const actor = DEMO_USERS[role];
  const mockApi = useMemo(() => instance.getPort(role), [instance, role]);
  const api = useMemo(() => {
    if (!firebaseConfig) return mockApi;
    return createFirebaseOfficeAdapter({
      ...firebaseConfig,
      actor: { id: actor.id, username: actor.username, display_name: actor.display_name },
      canEdit: actor.canEdit,
    });
  }, [firebaseConfig, mockApi, actor]);

  const handleReset = () => {
    setInstance(createMockOfficeInstance());
    setInstanceKey((k) => k + 1);
    setNotice("가상 문서와 템플릿 데이터를 초기 상태로 되돌렸습니다.");
  };

  const handleTriggerConflict = async () => {
    const updated = await instance.simulateExternalConflict(1);
    if (updated) {
      setNotice(
        `문서 #1("${updated.title}")의 서버 버전이 v${updated.version}(ETag ${updated.remote_etag})로 증가했습니다. 이미 열린 탭에서 저장하면 409 CONFLICT가 발생합니다.`,
      );
    }
  };

  return (
    <div className="h-dvh w-screen flex flex-col overflow-hidden bg-slate-100">
      {/* 독립 데모/프리뷰 전용 상단 컨트롤 바 (npm 패키지에 포함되지 않음) */}
      <header className="bg-slate-900 text-white px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`px-2 py-0.5 rounded font-bold text-[11px] inline-flex items-center gap-1 ${
              isFirebaseMode ? "bg-sky-600" : "bg-emerald-600"
            }`}
          >
            {isFirebaseMode && <Cloud className="w-3 h-3" />}
            {isFirebaseMode ? "FIREBASE PREVIEW" : "DEMO v0.1.0"}
          </span>
          <span className="font-semibold">
            {isFirebaseMode ? "하나복오피스 프리뷰" : "하나복오피스 정적 데모"}
          </span>
          <span className="text-slate-400 hidden md:inline">
            {isFirebaseMode
              ? `(Firebase 프로젝트: ${firebaseConfig?.projectId} · saenuree3 통합 시 hostHttpAdapter로 교체)`
              : "(메모리 가상 데이터 · 실제 API/DB 없음 · 새로고침 시 초기화)"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 bg-slate-800 rounded-lg px-2 py-1">
            <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span className="text-slate-300">역할:</span>
            {(Object.keys(DEMO_USERS) as DemoRole[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setRole(r);
                  setNotice(`역할을 "${DEMO_USERS[r].label}"로 전환했습니다.`);
                }}
                className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                  role === r
                    ? "bg-emerald-600 text-white"
                    : "text-slate-300 hover:bg-slate-700"
                }`}
              >
                {DEMO_USERS[r].label}
              </button>
            ))}
          </div>

          {!isFirebaseMode && (
            <>
              <button
                type="button"
                onClick={() => void handleTriggerConflict()}
                title="문서 #1의 서버 버전을 외부에서 올려 버전 충돌(409)을 시험합니다"
                className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold inline-flex items-center gap-1"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                충돌 시뮬레이션
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="px-2.5 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-white font-semibold inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                초기화
              </button>
            </>
          )}
        </div>
      </header>

      {notice && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-1.5 text-xs text-amber-900 flex items-center justify-between gap-2 shrink-0">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice("")}
            className="text-amber-700 font-semibold hover:underline"
          >
            닫기
          </button>
        </div>
      )}

      <main className="flex-1 min-h-0 overflow-hidden">
        <HanabokOfficeWorkspace
          key={instanceKey}
          api={api}
          templatesApi={mockApi}
          host={{
            church: {
              id: 0,
              name: isFirebaseMode ? "하나복오피스 (Firebase 프리뷰)" : "가상 교회 (데모)",
              slug: isFirebaseMode ? "preview" : "demo",
            },
            user: { id: actor.id, display_name: actor.display_name },
          }}
          departments={DEMO_DEPARTMENTS}
          onSubmitApproval={(doc) =>
            setNotice(
              `[프리뷰] "${doc.title}" 전자결재 상신은 호스트(saenuree3) 연동 환경에서 수행됩니다.`,
            )
          }
          onSubmitTemplateApproval={(sub) =>
            setNotice(
              `[프리뷰] "${sub.title}" 템플릿 제출물 결재 상신은 호스트(saenuree3) 연동 환경에서 수행됩니다.`,
            )
          }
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
