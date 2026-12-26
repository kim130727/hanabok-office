import { StrictMode, useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import {
  Cloud,
  Database,
  LogIn,
  LogOut,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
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
  type FirebaseOfficeWorkspacePort,
} from "./adapters/firebaseOfficeAdapter";
import {
  createFirebaseAuthClient,
  type FirebaseAuthUser,
} from "./adapters/firebaseAuth";
import {
  createIndexedDbDraftStore,
  type DraftRecord,
} from "./adapters/indexedDbDraftStore";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function DemoApp() {
  const firebaseConfig = useMemo(() => readFirebaseConfigFromEnv(import.meta.env), []);
  const isFirebaseMode = Boolean(firebaseConfig);

  const authClient = useMemo(() => {
    if (!firebaseConfig?.apiKey) return null;
    return createFirebaseAuthClient({
      apiKey: firebaseConfig.apiKey,
      projectId: firebaseConfig.projectId,
    });
  }, [firebaseConfig]);

  const draftStore = useMemo(
    () =>
      createIndexedDbDraftStore(
        firebaseConfig ? `hanabok_office_drafts_${firebaseConfig.projectId}` : "hanabok_office_drafts_demo",
      ),
    [firebaseConfig],
  );

  const [authUser, setAuthUser] = useState<FirebaseAuthUser | null>(
    () => authClient?.getCurrentUser() ?? null,
  );
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");

  const [drafts, setDrafts] = useState<DraftRecord[]>([]);
  const [draftModalOpen, setDraftModalOpen] = useState(false);
  const [syncingDraftId, setSyncingDraftId] = useState<number | null>(null);

  // 역할을 바꾸어도 같은 데모 인스턴스를 유지하며, 초기화 버튼만 새 인스턴스를 만든다.
  const [instanceKey, setInstanceKey] = useState(1);
  const [instance, setInstance] = useState(() => createMockOfficeInstance());
  const [role, setRole] = useState<DemoRole>("editor");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!authClient) return;
    return authClient.subscribe((user) => setAuthUser(user));
  }, [authClient]);

  const refreshDrafts = useCallback(async () => {
    try {
      const list = await draftStore.listDrafts();
      setDrafts(list);
    } catch {
      // ignore
    }
  }, [draftStore]);

  useEffect(() => {
    if (isFirebaseMode) {
      void refreshDrafts();
    }
  }, [isFirebaseMode, refreshDrafts]);

  const demoActor = DEMO_USERS[role];
  const activeActor = useMemo(() => {
    if (isFirebaseMode && authUser) {
      return {
        id: demoActor.id,
        username: authUser.email ?? authUser.uid,
        display_name: authUser.displayName,
        canEdit: demoActor.canEdit,
      };
    }
    return demoActor;
  }, [isFirebaseMode, authUser, demoActor]);

  const mockApi = useMemo(() => instance.getPort(role), [instance, role]);
  const firebaseApi = useMemo<FirebaseOfficeWorkspacePort | null>(() => {
    if (!firebaseConfig) return null;
    return createFirebaseOfficeAdapter({
      ...firebaseConfig,
      actor: {
        id: activeActor.id,
        username: activeActor.username,
        display_name: activeActor.display_name,
      },
      ownerUid: authUser?.uid ?? null,
      getIdToken: authClient ? () => authClient.getValidIdToken() : undefined,
      canEdit: activeActor.canEdit && (!authClient || Boolean(authUser)),
      draftStore,
      onDraftChange: () => {
        void refreshDrafts();
      },
    });
  }, [firebaseConfig, activeActor, authUser, authClient, draftStore, refreshDrafts]);

  const api = firebaseApi ?? mockApi;
  const unsyncedCount = drafts.filter((d) => !d.synced).length;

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

  const handleEmailAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!authClient) return;
    setAuthBusy(true);
    setAuthError("");
    try {
      const user =
        authMode === "signin"
          ? await authClient.signInWithEmail(emailInput, passwordInput)
          : await authClient.signUpWithEmail(emailInput, passwordInput);
      setAuthModalOpen(false);
      setPasswordInput("");
      setNotice(`Firebase 로그인 완료: ${user.displayName}`);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "로그인에 실패했습니다.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleAnonymousLogin = async () => {
    if (!authClient) return;
    setAuthBusy(true);
    setAuthError("");
    try {
      const user = await authClient.signInAnonymously();
      setAuthModalOpen(false);
      setNotice(`익명 로그인 완료: ${user.displayName}`);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "익명 로그인에 실패했습니다.");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = () => {
    authClient?.signOut();
    setNotice("Firebase 로그아웃되었습니다.");
  };

  const handleSyncDraft = async (docId: number) => {
    if (!firebaseApi) return;
    setSyncingDraftId(docId);
    try {
      const { document } = await firebaseApi.syncLocalDraft(docId);
      await refreshDrafts();
      setNotice(`임시 저장본 "${document.title}"을 Firestore(v${document.version})에 동기화했습니다.`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "임시 저장본 동기화에 실패했습니다.");
    } finally {
      setSyncingDraftId(null);
    }
  };

  const handleDeleteDraft = async (docId: number) => {
    await draftStore.deleteDraft(docId);
    await refreshDrafts();
  };

  const handleClearDrafts = async () => {
    await draftStore.clearAll();
    await refreshDrafts();
    setNotice("브라우저 IndexedDB 임시 저장본을 모두 비웠습니다.");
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
            {isFirebaseMode ? "FIREBASE SPARK" : "DEMO v0.1.0"}
          </span>
          <span className="font-semibold">
            {isFirebaseMode ? "하나복오피스 프리뷰" : "하나복오피스 정적 데모"}
          </span>
          <span className="text-slate-400 hidden md:inline">
            {isFirebaseMode
              ? `(Firestore JSON 분할 저장 · IndexedDB 임시 저장 · ${firebaseConfig?.projectId})`
              : "(메모리 가상 데이터 · 실제 API/DB 없음 · 새로고침 시 초기화)"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isFirebaseMode && (
            <>
              <button
                type="button"
                onClick={() => {
                  void refreshDrafts();
                  setDraftModalOpen(true);
                }}
                className={`px-2.5 py-1 rounded-lg font-semibold inline-flex items-center gap-1 transition-colors ${
                  unsyncedCount > 0
                    ? "bg-amber-600 hover:bg-amber-700 text-white"
                    : "bg-slate-800 hover:bg-slate-700 text-slate-200"
                }`}
                title="IndexedDB 브라우저 임시 저장본 관리"
              >
                <Database className="w-3.5 h-3.5" />
                임시 저장 ({drafts.length}
                {unsyncedCount > 0 ? ` · 미동기화 ${unsyncedCount}` : ""})
              </button>

              {authClient &&
                (authUser ? (
                  <div className="inline-flex items-center gap-1.5 bg-slate-800 rounded-lg px-2.5 py-1">
                    <span className="text-sky-300 font-semibold">{authUser.displayName}</span>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="text-slate-300 hover:text-white inline-flex items-center gap-1 ml-1"
                      title="Firebase 로그아웃"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      로그아웃
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError("");
                      setAuthModalOpen(true);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold inline-flex items-center gap-1"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    Firebase 로그인
                  </button>
                ))}
            </>
          )}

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

      {isFirebaseMode && !firebaseConfig?.apiKey && (
        <div className="bg-rose-50 border-b border-rose-200 px-4 py-1.5 text-xs text-rose-900 shrink-0">
          `VITE_FIREBASE_API_KEY` 환경 변수가 설정되지 않아 Firebase 로그인을 사용할 수 없습니다. 환경 변수에 Web API Key를 추가해 주세요.
        </div>
      )}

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
        {isFirebaseMode && authClient && !authUser ? (
          <div className="h-full w-full flex items-center justify-center p-6 bg-slate-50">
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 w-full max-w-md space-y-4 text-center">
              <div className="w-12 h-12 rounded-xl bg-sky-100 text-sky-700 mx-auto flex items-center justify-center">
                <Cloud className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-bold text-slate-900">하나복오피스 Firebase 로그인</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Firestore 보안 규칙이 적용되어 있어 로그인한 사용자만 문서를 조회하고 저장할 수 있습니다.
                </p>
              </div>
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthError("");
                    setAuthModalOpen(true);
                  }}
                  className="w-full py-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <LogIn className="w-4 h-4" />
                  이메일로 로그인 / 회원가입
                </button>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void handleAnonymousLogin()}
                  className="w-full py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold disabled:opacity-50"
                >
                  {authBusy ? "로그인 중..." : "익명으로 바로 시작"}
                </button>
              </div>
              {authError && (
                <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {authError}
                </p>
              )}
            </div>
          </div>
        ) : (
          <HanabokOfficeWorkspace
            key={instanceKey}
            api={api}
            templatesApi={mockApi}
            host={{
              church: {
                id: 0,
                name: isFirebaseMode ? "하나복오피스 (Firebase Spark)" : "가상 교회 (데모)",
                slug: isFirebaseMode ? "preview" : "demo",
              },
              user: { id: activeActor.id, display_name: activeActor.display_name },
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
        )}
      </main>

      {/* Firebase Authentication 모달 */}
      {authModalOpen && authClient && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-sm overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">
                {authMode === "signin" ? "Firebase 로그인" : "Firebase 회원가입"}
              </h2>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleEmailAuthSubmit(e)} className="p-4 space-y-3 text-xs">
              <div>
                <label className="block text-slate-600 font-semibold mb-1">이메일</label>
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="user@example.com"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-semibold mb-1">비밀번호 (6자 이상)</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              {authError && (
                <p className="text-rose-600 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-2 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-semibold"
              >
                {authBusy ? "처리 중..." : authMode === "signin" ? "이메일로 로그인" : "회원가입"}
              </button>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthError("");
                    setAuthMode((m) => (m === "signin" ? "signup" : "signin"));
                  }}
                  className="text-sky-700 hover:underline font-medium"
                >
                  {authMode === "signin" ? "새 계정 만들기" : "기존 계정으로 로그인"}
                </button>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void handleAnonymousLogin()}
                  className="text-slate-600 hover:text-slate-900 font-semibold underline"
                >
                  익명으로 빠르게 체험
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* IndexedDB 임시 저장본 관리 모달 */}
      {draftModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">IndexedDB 임시 저장본</h2>
                <p className="text-[11px] text-slate-500">
                  문서 저장 시 브라우저 IndexedDB에 먼저 임시 보관된 뒤 Firestore에 분할 저장됩니다.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDraftModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 max-h-80 overflow-y-auto space-y-2 text-xs">
              {drafts.length === 0 ? (
                <p className="text-slate-500 text-center py-6">임시 저장된 문서가 없습니다.</p>
              ) : (
                drafts.map((draft) => (
                  <div
                    key={draft.docId}
                    className="border border-slate-200 rounded-lg p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-slate-900 truncate">{draft.title}</span>
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">
                          {draft.docType}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            draft.synced
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {draft.synced ? "동기화됨" : "미동기화"}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {formatBytes(draft.byteLength)} · {new Date(draft.updatedAt).toLocaleString("ko-KR")}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!draft.synced && (
                        <button
                          type="button"
                          disabled={syncingDraftId === draft.docId}
                          onClick={() => void handleSyncDraft(draft.docId)}
                          className="px-2 py-1 rounded bg-sky-600 hover:bg-sky-700 text-white font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                        >
                          <RefreshCw className="w-3 h-3" />
                          재동기화
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleDeleteDraft(draft.docId)}
                        className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        title="임시 저장본 삭제"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {drafts.length > 0 && (
              <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex justify-end">
                <button
                  type="button"
                  onClick={() => void handleClearDrafts()}
                  className="text-xs text-rose-600 hover:underline font-semibold"
                >
                  임시 저장본 전체 비우기
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <DemoApp />
  </StrictMode>,
);
