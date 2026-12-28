/**
 * Firebase Authentication REST 클라이언트 (Spark 무료 요금제 · 데모/프리뷰 전용).
 *
 * - 추가 npm 의존성 없이 Identity Toolkit / Secure Token REST API를 호출한다.
 * - 이메일/비밀번호 로그인·회원가입 및 익명 로그인을 지원한다.
 * - ID 토큰 만료 전 refreshToken으로 자동 갱신하여 Firestore 보안 규칙(request.auth != null)을 통과한다.
 */

export interface FirebaseAuthUser {
  uid: string;
  email: string | null;
  isAnonymous: boolean;
  displayName: string;
  idToken: string;
  refreshToken: string;
  expiresAt: number; // epoch ms
}

export interface FirebaseAuthClient {
  getCurrentUser(): FirebaseAuthUser | null;
  getValidIdToken(): Promise<string | null>;
  signInWithEmail(email: string, password: string): Promise<FirebaseAuthUser>;
  signUpWithEmail(email: string, password: string): Promise<FirebaseAuthUser>;
  signInAnonymously(): Promise<FirebaseAuthUser>;
  signOut(): void;
  subscribe(listener: (user: FirebaseAuthUser | null) => void): () => void;
}

export interface FirebaseAuthOptions {
  apiKey: string;
  projectId: string;
  fetchImpl?: typeof fetch;
  storage?: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null;
}

const IDENTITY_BASE = "https://identitytoolkit.googleapis.com/v1";
const SECURE_TOKEN_BASE = "https://securetoken.googleapis.com/v1";
const EXPIRY_BUFFER_MS = 60_000;

interface IdentityResponse {
  idToken: string;
  refreshToken: string;
  expiresIn: string;
  localId: string;
  email?: string;
}

interface RefreshResponse {
  id_token: string;
  refresh_token: string;
  expires_in: string;
  user_id: string;
}

function mapFirebaseAuthError(rawCode?: string): string {
  switch (rawCode) {
    case "EMAIL_EXISTS":
      return "이미 가입된 이메일입니다.";
    case "INVALID_EMAIL":
      return "올바른 이메일 형식이 아닙니다.";
    case "WEAK_PASSWORD":
    case "WEAK_PASSWORD : Password should be at least 6 characters":
      return "비밀번호는 6자 이상이어야 합니다.";
    case "EMAIL_NOT_FOUND":
    case "INVALID_PASSWORD":
    case "INVALID_LOGIN_CREDENTIALS":
      return "이메일 또는 비밀번호가 올바르지 않습니다.";
    case "USER_DISABLED":
      return "비활성화된 계정입니다.";
    case "CONFIGURATION_NOT_FOUND":
      return "Firebase 콘솔에서 Authentication(인증) 서비스의 [시작하기]를 먼저 눌러 활성화해 주세요.";
    case "OPERATION_NOT_ALLOWED":
      return "Firebase 콘솔에서 해당 로그인 방식(이메일/익명)을 활성화해 주세요.";
    case "ADMIN_RESTRICTED_OPERATION":
      return "Firebase 콘솔에서 익명 로그인을 활성화해 주세요.";
    default:
      return rawCode ? `Firebase 인증 오류: ${rawCode}` : "Firebase 인증에 실패했습니다.";
  }
}

export function createFirebaseAuthClient(options: FirebaseAuthOptions): FirebaseAuthClient {
  const fetchFn = options.fetchImpl ?? fetch;
  const storageKey = `hanabok_office_fb_auth_${options.projectId}`;
  const storage =
    options.storage !== undefined
      ? options.storage
      : typeof window !== "undefined"
        ? window.localStorage
        : null;

  const listeners = new Set<(user: FirebaseAuthUser | null) => void>();

  const loadStored = (): FirebaseAuthUser | null => {
    if (!storage) return null;
    try {
      const raw = storage.getItem(storageKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as FirebaseAuthUser;
      if (!parsed?.uid || !parsed?.refreshToken) return null;
      return parsed;
    } catch {
      return null;
    }
  };

  let currentUser: FirebaseAuthUser | null = loadStored();

  let generation = 0;
  let pendingRefresh: {user: FirebaseAuthUser; token: Promise<string>} | undefined;

  const persist = (user: FirebaseAuthUser | null) => {
    currentUser = user;
    if (storage) {
      try {
        if (user) storage.setItem(storageKey, JSON.stringify(user));
        else storage.removeItem(storageKey);
      } catch {
        // ignore storage quota errors
      }
    }
    for (const listener of listeners) {
      try { listener(user); } catch { /* Other subscribers still receive the change. */ }
    }
  };

  const toUser = (data: IdentityResponse, isAnonymous: boolean): FirebaseAuthUser => {
    const expiresInSec = Number(data.expiresIn || "3600");
    const email = data.email ?? null;
    return {
      uid: data.localId,
      email,
      isAnonymous,
      displayName: email ? email.split("@")[0] : `익명(${data.localId.slice(0, 6)})`,
      idToken: data.idToken,
      refreshToken: data.refreshToken,
      expiresAt: Date.now() + expiresInSec * 1000,
    };
  };

  const postIdentity = async (
    endpoint: string,
    payload: Record<string, unknown>,
  ): Promise<IdentityResponse> => {
    const url = `${IDENTITY_BASE}/${endpoint}?key=${encodeURIComponent(options.apiKey)}`;
    const res = await fetchFn(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as IdentityResponse & { error?: { message?: string } };
    if (!res.ok) {
      throw new Error(mapFirebaseAuthError(data.error?.message));
    }
    return data;
  };

  const refreshIdToken = async (user: FirebaseAuthUser): Promise<FirebaseAuthUser> => {
    const url = `${SECURE_TOKEN_BASE}/token?key=${encodeURIComponent(options.apiKey)}`;
    const body = new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: user.refreshToken,
    });
    const res = await fetchFn(url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
    if (!res.ok) {
      throw new Error("세션이 만료되었습니다. 다시 로그인해 주세요.");
    }
    const data = (await res.json()) as RefreshResponse;
    const expiresInSec = Number(data.expires_in || "3600");
    if (currentUser !== user || data.user_id !== user.uid || !data.id_token || !data.refresh_token ||
        !Number.isFinite(expiresInSec) || expiresInSec <= 0) throw new Error("세션 갱신을 확인하지 못했습니다.");
    const refreshed: FirebaseAuthUser = {
      ...user,
      idToken: data.id_token,
      refreshToken: data.refresh_token,
      expiresAt: Date.now() + expiresInSec * 1000,
    };
    persist(refreshed);
    return refreshed;
  };

  return {
    getCurrentUser() {
      return currentUser;
    },

    async getValidIdToken() {
      if (!currentUser) return null;
      if (Date.now() + EXPIRY_BUFFER_MS < currentUser.expiresAt) {
        return currentUser.idToken;
      }
      const user = currentUser;
      if (pendingRefresh?.user !== user) {
        const token = refreshIdToken(user).then(next => {
          if (currentUser !== next) throw new Error("로그인 계정이 변경되었습니다.");
          return next.idToken;
        }).catch(error => {
          if (currentUser === user) persist(null);
          throw error;
        }).finally(() => {
          if (pendingRefresh?.user === user) pendingRefresh = undefined;
        });
        pendingRefresh = {user, token};
      }
      return pendingRefresh.token;
    },

    async signInWithEmail(email, password) {
      const attempt = ++generation;
      const data = await postIdentity("accounts:signInWithPassword", {
        email: email.trim(),
        password,
        returnSecureToken: true,
      });
      if (attempt !== generation) throw new Error("로그인 요청이 취소되었습니다.");
      const user = toUser(data, false);
      persist(user);
      return user;
    },

    async signUpWithEmail(email, password) {
      const attempt = ++generation;
      const data = await postIdentity("accounts:signUp", {
        email: email.trim(),
        password,
        returnSecureToken: true,
      });
      if (attempt !== generation) throw new Error("로그인 요청이 취소되었습니다.");
      const user = toUser(data, false);
      persist(user);
      return user;
    },

    async signInAnonymously() {
      const attempt = ++generation;
      const data = await postIdentity("accounts:signUp", {
        returnSecureToken: true,
      });
      if (attempt !== generation) throw new Error("로그인 요청이 취소되었습니다.");
      const user = toUser(data, true);
      persist(user);
      return user;
    },

    signOut() {
      generation++;
      persist(null);
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
