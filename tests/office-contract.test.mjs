import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";

const transpiledCache = new Map();

async function transpileToDataUrl(fileUrl) {
  const key = fileUrl.href;
  if (transpiledCache.has(key)) return transpiledCache.get(key);

  const source = await readFile(fileUrl, "utf8");
  let { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });

  // 상대 경로 런타임 import를 재귀적으로 data URL로 변환한다.
  const importRegex = /(from\s+["'])(\.\.?\/[^"']+)(["'])/g;
  const matches = [...outputText.matchAll(importRegex)];
  for (const m of matches) {
    const relSpec = m[2];
    const targetPath = relSpec.endsWith(".ts") ? relSpec : `${relSpec}.ts`;
    const resolvedUrl = new URL(targetPath, fileUrl);
    const depDataUrl = await transpileToDataUrl(resolvedUrl);
    outputText = outputText.replace(m[0], `${m[1]}${depDataUrl}${m[3]}`);
  }

  const dataUrl = "data:text/javascript;base64," + Buffer.from(outputText).toString("base64");
  transpiledCache.set(key, dataUrl);
  return dataUrl;
}

async function loadTs(relPath) {
  const dataUrl = await transpileToDataUrl(new URL(relPath, import.meta.url));
  return import(dataUrl);
}

const { createOfficeDemo } = await loadTs("../demo/adapters/demo.ts");
const { createHostOfficeAdapter, createHostOfficeFilePort, OfficeHttpError } = await loadTs(
  "../src/adapters/office/hostHttpAdapter.ts",
);
const {
  createFirebaseOfficeAdapter,
  readFirebaseConfigFromEnv,
  splitUtf8ByMaxBytes,
} = await loadTs("../demo/adapters/firebaseOfficeAdapter.ts");
const { createMemoryDraftStore } = await loadTs("../demo/adapters/indexedDbDraftStore.ts");
const { createFirebaseAuthClient } = await loadTs("../demo/adapters/firebaseAuth.ts");

test("office demo keeps a private byte copy and rejects a stale save", async () => {
  const file = createOfficeDemo(Uint8Array.of(1));
  const { etag } = await file.read();
  const edit = Uint8Array.of(2);
  await file.save(edit, etag);
  edit[0] = 3;
  await assert.rejects(file.save(edit, etag), /CONFLICT/);
  assert.deepEqual(new Uint8Array((await file.read()).buffer), Uint8Array.of(2));
});

test("CORE-131~140 memory snapshots verify hashes and serialize concurrent writes", async () => {
  const file = createOfficeDemo(Uint8Array.of(0));
  const bytes = new TextEncoder().encode("abc");
  const saved = await Promise.all([file.save(bytes, "1"), file.save(bytes, "1")]);
  assert.deepEqual(saved[0], saved[1]);
  assert.equal(saved[0].version, 2);
  assert.equal(saved[0].sha256, "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  const attempts = await Promise.allSettled([file.save(Uint8Array.of(1), "2"), file.save(Uint8Array.of(2), "2")]);
  assert.equal(attempts.filter(a => a.status === "fulfilled").length, 1);
  assert.equal((await file.read()).etag, "3");
  const drafts = createMemoryDraftStore();
  await drafts.saveDraft({docId: 1, content: "new", synced: false});
  await drafts.markSynced(1, "v2", "old");
  assert.equal((await drafts.getDraft(1)).synced, false);
});

test("hostHttpAdapter sends X-Expected-ETag and surfaces 409 CONFLICT as OfficeHttpError", async () => {
  const captured = [];
  const fakeFetch = async (url, init = {}) => {
    captured.push({ url, method: init.method || "GET", headers: init.headers || {} });
    if (init.method === "PUT") {
      return new Response(JSON.stringify({ detail: "동시 수정 충돌", code: "CONFLICT" }), {
        status: 409,
        headers: { "content-type": "application/json" },
      });
    }
    return new Response(new Uint8Array([80, 75, 3, 4]), {
      status: 200,
      headers: { ETag: "etag-v1", "X-Document-Version": "1" },
    });
  };

  const host = createHostOfficeAdapter({
    baseUrl: "https://example.invalid",
    getCsrfToken: () => "csrf-test",
    fetchImpl: fakeFetch,
  });
  const port = createHostOfficeFilePort(host, 42, "테스트 저장");

  const { buffer, etag } = await port.read();
  assert.equal(etag, "etag-v1");
  assert.equal(buffer.byteLength, 4);

  await assert.rejects(
    port.save(new Uint8Array([1, 2, 3]), "etag-v1"),
    (err) => err instanceof OfficeHttpError && err.status === 409 && err.code === "CONFLICT",
  );
  assert.equal(captured[1].headers["X-Expected-ETag"], "etag-v1");
  assert.equal(captured[1].headers["X-CSRFToken"], "csrf-test");
});

test("splitUtf8ByMaxBytes respects UTF-8 byte limits without splitting multibyte or surrogate chars", () => {
  const sample = "하나복오피스🚀문서분할저장테스트🎉ABC";
  const chunks = splitUtf8ByMaxBytes(sample, 10);
  assert.ok(chunks.length > 1);
  assert.equal(chunks.join(""), sample);
  const enc = new TextEncoder();
  for (const chunk of chunks) {
    assert.ok(enc.encode(chunk).byteLength <= 10);
  }
});

test("firebaseOfficeAdapter operates on Spark plan without Storage, chunks JSON in Firestore, and preserves IndexedDB drafts", async () => {
  assert.equal(readFirebaseConfigFromEnv({}), null);
  // Storage 버킷 없이 projectId만으로 활성화되어야 한다.
  const cfg = readFirebaseConfigFromEnv({
    VITE_FIREBASE_PROJECT_ID: "spark-proj",
    VITE_FIREBASE_API_KEY: "test-key",
  });
  assert.equal(cfg?.projectId, "spark-proj");

  const store = new Map(); // Firestore path -> document
  const authHeadersSeen = [];
  let commits = 0;
  let fault = "";

  const fakeFetch = async (url, init = {}) => {
    const u = String(url);
    assert.ok(!u.includes("firebasestorage.googleapis.com"), "Firebase Storage must not be called");

    const method = init.method || "GET";
    if (init.headers?.Authorization) {
      authHeadersSeen.push(init.headers.Authorization);
    }

    if (u.includes(":runQuery") && method === "POST") {
      const { structuredQuery } = JSON.parse(init.body);
      const col = structuredQuery.from[0].collectionId;
      const filter = structuredQuery.where?.fieldFilter;
      const fieldPath = filter?.field?.fieldPath;
      const op = filter?.op;
      const prefix = `${col}/`;
      const rows = [];
      for (const [k, v] of store.entries()) {
        if (!k.startsWith(prefix) || k.slice(prefix.length).includes("/")) continue;
        const fieldVal = v.fields?.[fieldPath]?.stringValue;
        if (op === "EQUAL" && fieldVal === filter.value.stringValue) {
          rows.push({ document: v });
        } else if (
          op === "IN" &&
          filter.value.arrayValue.values.some((x) => x.stringValue === fieldVal)
        ) {
          rows.push({ document: v });
        }
      }
      return new Response(JSON.stringify(rows.length ? rows : [{ readTime: "now" }]), {
        status: 200,
      });
    }

    if (u.includes("/documents:commit") && method === "POST") {
      const { writes } = JSON.parse(init.body);
      const staged = new Map(store);
      const updateTime = new Date(++commits * 1000).toISOString();
      for (const [i, write] of writes.entries()) {
        const path = (write.update?.name ?? write.delete).split("/documents/")[1];
        if (i === 1 && fault === "interrupt") return new Response(null, { status: 503 });
        const pre = write.currentDocument;
        if (pre && ((pre.exists === false && store.has(path)) ||
            (pre.updateTime && (fault === "race" || store.get(path)?.updateTime !== pre.updateTime)))) {
          return Response.json({ error: { status: "FAILED_PRECONDITION" } }, { status: 400 });
        }
        if (write.delete) staged.delete(path);
        else staged.set(path, { ...write.update, updateTime });
      }
      store.clear();
      for (const [key, value] of staged) store.set(key, value);
      if (fault === "lost-response") throw new Error("lost response");
      return Response.json({ commitTime: updateTime });
    }
    const pathPart = u.split("/documents/")[1].split("?")[0];
    if (method === "PATCH") {
      const body = JSON.parse(init.body);
      store.set(pathPart, body);
      return new Response(JSON.stringify(body), { status: 200 });
    }
    if (method === "DELETE") {
      store.delete(pathPart);
      return new Response(null, { status: 200 });
    }
    if (method === "GET") {
      if (store.has(pathPart)) {
        if (fault === "corrupt-read" && pathPart.endsWith("/chunks/0")) {
          const damaged = structuredClone(store.get(pathPart));
          damaged.fields.sha256.stringValue = "damaged";
          return Response.json(damaged);
        }
        return new Response(JSON.stringify(store.get(pathPart)), { status: 200 });
      }
      // Missing Firestore document paths have an even segment count.
      if (pathPart.split("/").length % 2 === 0) return new Response(null, {status:404});
      // 컬렉션 목록 조회
      const prefix = `${pathPart}/`;
      const docs = [];
      for (const [k, v] of store.entries()) {
        if (k.startsWith(prefix) && !k.slice(prefix.length).includes("/")) {
          docs.push(v);
        }
      }
      if (fault === "pages" || fault === "repeat") {
        const token = new URL(u).searchParams.get("pageToken");
        if (token) assert.equal(token, "next+/=");
        return Response.json({documents: token ? docs.slice(1) : docs.slice(0,1),
          nextPageToken: token && fault === "pages" ? undefined : "next+/="});
      }
      return new Response(JSON.stringify({ documents: docs }), { status: 200 });
    }
    return new Response(null, { status: 200 });
  };

  const draftStore = createMemoryDraftStore();
  const api = createFirebaseOfficeAdapter({
    ...cfg,
    maxChunkBytes: 64, // 강제로 여러 청크 분할 검증
    draftStore,
    ownerUid: "uid-123",
    getIdToken: async () => "id-token-xyz",
    fetchImpl: fakeFetch,
  });

  // 1) 텍스트 문서 생성 및 JSON 청크 분할 검증
  const longMarkdown = "# 하나복오피스 주보\n" + "감사합니다. 은혜로운 주일 되세요. ".repeat(10);
  const { document: created } = await api.createDocument({
    title: "주보 초안",
    doc_type: "MD",
    visibility: "OFFICIAL",
    content: longMarkdown,
  });
  assert.equal(created.version, 1);
  assert.equal(created.remote_etag, "v1");
  assert.equal(created.storage_provider, "FIRESTORE");
  assert.ok(authHeadersSeen.includes("Bearer id-token-xyz"));

  const metaDoc = store.get(`hanabok_office_documents/${created.id}`);
  assert.equal(metaDoc.fields.owner_uid.stringValue, "uid-123");
  const initialChunkCount = Number(metaDoc.fields.chunk_count.integerValue);
  assert.ok(initialChunkCount > 2, `expected multiple chunks, got ${initialChunkCount}`);

  // 불러오기 복원 검증
  const detail = await api.getDocument(created.id);
  assert.equal(detail.text_content, longMarkdown);

  // IndexedDB 임시 저장 동기화 상태 검증
  const syncedDraft = await draftStore.getDraft(created.id);
  assert.equal(syncedDraft?.synced, true);
  assert.equal(syncedDraft?.content, longMarkdown);

  // 2) 짧은 내용으로 업데이트 시 남은 구 청크 정리 검증
  const { document: shrunk } = await api.updateDocument(created.id, {
    content: "짧은 본문",
    expected_etag: "v1",
  });
  assert.equal(shrunk.version, 2);
  const shrunkMeta = store.get(`hanabok_office_documents/${created.id}`);
  const shrunkChunkCount = Number(shrunkMeta.fields.chunk_count.integerValue);
  assert.ok(shrunkChunkCount < initialChunkCount);
  assert.equal(store.has(`hanabok_office_documents/${created.id}/chunks/${initialChunkCount - 1}`), false);

  // 3) 바이너리(DOCX) 저장 & 불러오기 + 409 CONFLICT 검증
  const { document: docxDoc } = await api.createDocument({
    title: "예산안",
    department_id: 2,
    doc_type: "DOCX",
    visibility: "PRIVATE",
  });
  const payloadBytes = new Uint8Array(200);
  for (let i = 0; i < payloadBytes.length; i++) payloadBytes[i] = i % 256;

  const { document: savedBin } = await api.saveDocumentBytes(docxDoc.id, payloadBytes, {
    expectedEtag: "v1",
  });
  assert.equal(savedBin.version, 2);
  const loaded = await api.getDocumentBytes(docxDoc.id);
  assert.deepEqual(new Uint8Array(loaded.buffer), payloadBytes);

  // CORE-131~140: hashes, ordering, rollback, stale version, ambiguous acknowledgement.
  const key = "hanabok_office_documents/" + docxDoc.id;
  const first = key + "/chunks/0";
  const firstDoc = structuredClone(store.get(first));
  const meta = store.get(key).fields;
  assert.match(savedBin.content_sha256, /^[0-9a-f]{64}$/);
  assert.equal(meta.commit_marker.stringValue, "2:" + meta.chunk_count.integerValue + ":" + savedBin.content_sha256);
  for (const [field, value, code] of [
    ["index", {integerValue:"1"}, "CHUNK_ORDER"],
    ["version", {integerValue:"1"}, "CHUNK_VERSION"],
    ["sha256", {stringValue:"wrong"}, "CHUNK_HASH"],
    ["byte_length", {integerValue:"0"}, "CHUNK_LENGTH"],
  ]) {
    store.get(first).fields[field] = value;
    await assert.rejects(api.getDocumentBytes(docxDoc.id), e => e.code === code);
    store.set(first, structuredClone(firstDoc));
  }
  store.delete(first);
  await assert.rejects(api.getDocumentBytes(docxDoc.id), e => e.code === "CHUNK_MISSING");
  store.set(first, firstDoc);
  const checksum = meta.content_sha256.stringValue;
  const marker = meta.commit_marker.stringValue;
  meta.content_sha256.stringValue = "0".repeat(64);
  await assert.rejects(api.getDocumentBytes(docxDoc.id), e => e.code === "COMMIT_MARKER");
  meta.commit_marker.stringValue = marker.replace(checksum, meta.content_sha256.stringValue);
  await assert.rejects(api.getDocumentBytes(docxDoc.id), e => e.code === "FILE_HASH");
  meta.content_sha256.stringValue = checksum;
  meta.commit_marker.stringValue = marker;
  const snapshot = structuredClone(store);
  for (const mode of ["interrupt", "race"]) {
    fault = mode;
    await assert.rejects(api.saveDocumentBytes(docxDoc.id, Uint8Array.of(1, 2), {expectedEtag:"v2"}),
      e => mode === "race" ? e.code === "CONFLICT" : e.status === 503);
    assert.deepEqual(store, snapshot);
    assert.equal((await draftStore.getDraft(docxDoc.id)).synced, false);
  }
  fault = "lost-response";
  const next = Uint8Array.of(4, 5, 6);
  await assert.rejects(api.saveDocumentBytes(docxDoc.id, next, {expectedEtag:"v2"}), /lost response/);
  const attempts = commits;
  fault = "";
  const replay = await api.saveDocumentBytes(docxDoc.id, next, {expectedEtag:"v2"});
  assert.equal(replay.document.version, 3);
  assert.equal(commits, attempts);
  assert.equal((await draftStore.getDraft(docxDoc.id)).synced, true);
  assert.deepEqual(new Uint8Array((await api.getDocumentBytes(docxDoc.id)).buffer), next);

  fault = "corrupt-read";
  await assert.rejects(api.updateDocument(created.id, {content:"검증용",expected_etag:"v2"}), e => e.code === "CHUNK_HASH");
  assert.equal((await draftStore.getDraft(created.id)).synced, false);
  fault = "";
  const confirmed = await api.updateDocument(created.id, {content:"검증용",expected_etag:"v2"});
  assert.equal(confirmed.document.version, 3);
  assert.equal((await draftStore.getDraft(created.id)).synced, true);
  const renamed = await api.updateDocument(created.id, {title:"제목만 변경", expected_etag:"v3"});
  assert.equal(renamed.document.content_sha256, confirmed.document.content_sha256);
  assert.equal((await api.getDocument(created.id)).text_content, "검증용");

  // 목록 조회 시 생성한 문서들이 모두 반환되는지 검증
  const listed = await api.listDocuments();
  assert.equal(listed.documents.length, 2);
  assert.ok(listed.documents.some((d) => d.id === created.id));
  assert.equal(listed.documents.find(d => d.id === docxDoc.id).department.id, 2);
  fault = "pages";
  assert.deepEqual((await api.listDocuments()).documents, listed.documents);
  fault = "repeat";
  await assert.rejects(api.listDocuments(), /반복/);
  fault = "";

  // 용량 한도 초과 시 413 PAYLOAD_TOO_LARGE 검증
  const strictApi = createFirebaseOfficeAdapter({
    ...cfg,
    maxDocumentBytes: 100,
    draftStore,
    fetchImpl: fakeFetch,
  });
  await assert.rejects(
    strictApi.createDocument({
      title: "용량 초과 테스트",
      doc_type: "TXT",
      visibility: "OFFICIAL",
      content: "A".repeat(120),
    }),
    (err) => err.status === 413 && err.code === "PAYLOAD_TOO_LARGE",
  );

  await assert.rejects(
    api.saveDocumentBytes(docxDoc.id, Uint8Array.of(9), { expectedEtag: "v1" }),
    (err) => err.status === 409 && err.code === "CONFLICT",
  );

  // CORE-151~155: two tabs and a second actor share one simulated Firestore.
  const client = id => createFirebaseOfficeAdapter({
    ...cfg, draftStore:createMemoryDraftStore(), ownerUid:"uid-123",
    actor:{id, username:"user"+id, display_name:"편집자"+id},
    getIdToken:async () => "id-token-xyz", fetchImpl:fakeFetch,
  });
  const tab = client(1);
  const other = client(2);
  const base = await tab.getDocumentBytes(docxDoc.id);
  const stale = {expectedEtag:base.etag, expectedTitle:base.title};
  await other.saveDocumentBytes(docxDoc.id, Uint8Array.of(42), stale);
  for (const writer of [api, tab]) {
    await assert.rejects(writer.saveDocumentBytes(docxDoc.id, Uint8Array.of(99), stale), e => e.status === 409);
  }
  const fresh = await tab.getDocumentBytes(docxDoc.id);
  await other.updateDocument(docxDoc.id, {title:"새 이름", expected_etag:fresh.etag});
  await assert.rejects(tab.saveDocumentBytes(docxDoc.id, Uint8Array.of(10), {
    expectedEtag:fresh.etag, expectedTitle:fresh.title,
  }), e => e.code === "RENAMED");
  assert.deepEqual(new Uint8Array((await api.getDocumentBytes(docxDoc.id)).buffer), Uint8Array.of(42));
  await other.deleteDocument(docxDoc.id);
  await assert.rejects(tab.saveDocumentBytes(docxDoc.id, Uint8Array.of(10), stale), e => e.status === 404);
  assert.equal(store.has(key), false);

  // Legacy chunks retain their old shape until the next successful content commit.
  const legacyKey = "hanabok_office_documents/" + created.id;
  const legacy = store.get(legacyKey);
  delete legacy.fields.commit_marker;
  delete legacy.fields.content_sha256;
  for (let i = 0; i < Number(legacy.fields.chunk_count.integerValue); i++) {
    delete store.get(legacyKey + "/chunks/" + i).fields.sha256;
  }
  assert.equal((await api.getDocument(created.id)).text_content, "검증용");
  const previousTime = legacy.updateTime;
  delete legacy.updateTime;
  await assert.rejects(api.updateDocument(created.id, {title:"충돌"}), e => e.code === "MISSING_UPDATE_TIME");
  legacy.updateTime = previousTime;
  const upgraded = await api.updateDocument(created.id, {content:"새 본문", expected_etag:"v3"});
  assert.match(upgraded.document.content_sha256, /^[0-9a-f]{64}$/);
  assert.equal((await api.getDocument(created.id)).text_content, "새 본문");

  // 4) 삭제 시 청크 및 임시 저장본 함께 제거 검증
  await api.deleteDocument(created.id);
  assert.equal(store.has(`hanabok_office_documents/${created.id}`), false);
  assert.equal(store.has(`hanabok_office_documents/${created.id}/chunks/0`), false);
  assert.equal(await draftStore.getDraft(created.id), null);
});

test("firebaseAuthClient signs in and automatically refreshes expired ID tokens", async () => {
  const calls = [];
  const fakeFetch = async (url) => {
    const u = String(url);
    calls.push(u);
    if (u.includes("accounts:signInWithPassword")) {
      return new Response(
        JSON.stringify({
          idToken: "tok-1",
          refreshToken: "ref-1",
          expiresIn: "0", // 즉시 만료로 설정해 refresh 경로 검증
          localId: "user-abc",
          email: "pastor@hanabok.org",
        }),
        { status: 200 },
      );
    }
    if (u.includes("securetoken.googleapis.com/v1/token")) {
      return new Response(
        JSON.stringify({
          id_token: "tok-2",
          refresh_token: "ref-2",
          expires_in: "3600",
          user_id: "user-abc",
        }),
        { status: 200 },
      );
    }
    return new Response("unexpected", { status: 400 });
  };

  const auth = createFirebaseAuthClient({
    apiKey: "test-key",
    projectId: "spark-proj",
    fetchImpl: fakeFetch,
    storage: null,
  });

  const user = await auth.signInWithEmail("pastor@hanabok.org", "secret123");
  assert.equal(user.uid, "user-abc");
  assert.equal(user.email, "pastor@hanabok.org");

  const validToken = await auth.getValidIdToken();
  assert.equal(validToken, "tok-2");
  assert.equal(calls.length, 2);

  auth.signOut();
  assert.equal(auth.getCurrentUser(), null);
});

test("CORE-141~150 초안 한도·저장 공간 경고·원본 식별", async () => {
  const { matchesDraft, draftWarning, draftLimit, delays } = await loadTs("../src/adapters/office/recovery.ts");
  assert.deepEqual(delays, [3,8,30,60]);
  assert.equal(draftWarning(draftLimit), "");
  assert.match(draftWarning(draftLimit+1), /10 MiB/);
  assert.match(draftWarning(10, {quota:100, usage:80}), /90%/);
  assert.equal(draftWarning(9, {quota:100, usage:80}), "");
  const doc = {id:1, title:"a", doc_type:"DOCX", version:1, remote_etag:"1"};
  const draft = {...doc, baseHash:"hash"};
  assert.equal(matchesDraft(draft, doc, "hash"), true);
  for (const key of Object.keys(doc)) assert.equal(matchesDraft(draft, {...doc, [key]:null}, "hash"), false);
  assert.equal(matchesDraft(draft, doc, "other"), false);
  assert.equal(matchesDraft({...draft, baseHash:""}, doc, ""), false);
});

test("CORE-151~160 조건부 저장 경합과 삭제·이름 변경·독립 사본", async () => {
  const { conflictReason, checkOriginal, saveSeparate } = await loadTs("../src/adapters/office/versionConflict.ts");
  const doc = {id:7, title:"회의", doc_type:"DOCX", remote_etag:"1"};
  const file = createOfficeDemo(Uint8Array.of(1));
  const original = await file.read();
  checkOriginal(doc, original);
  assert.throws(() => checkOriginal({...doc, remote_etag:""}, original), e => conflictReason(e) === "changed");
  await file.save(Uint8Array.of(2), original.etag);
  await assert.rejects(file.save(Uint8Array.of(3), original.etag), e => conflictReason(e) === "changed");
  assert.throws(() => checkOriginal(doc, {etag:"2"}), e => conflictReason(e) === "changed");
  assert.throws(() => checkOriginal(doc, {etag:"1", title:"변경"}), e => conflictReason(e) === "renamed");
  assert.equal(conflictReason({status:404}), "deleted");
  assert.equal(conflictReason({status:412}), "changed");
  assert.equal(conflictReason({status:403}), undefined);
  assert.equal(conflictReason({status:500}), undefined);
  const api = {async uploadDocument({file,visibility}) {
    assert.equal(visibility, "PRIVATE");
    assert.deepEqual(new Uint8Array(await file.arrayBuffer()), Uint8Array.of(3));
    return {document:{id:8}};
  }};
  assert.equal(await saveSeparate(api,doc,Uint8Array.of(3)),8);
  await assert.rejects(saveSeparate({uploadDocument:async()=>({document:doc})},doc,Uint8Array.of(3)), /번호/);
  assert.deepEqual(new Uint8Array((await file.read()).buffer),Uint8Array.of(2));
});

const { createAuthorizedWorkspace } = await loadTs("../src/serverAccess.ts");
const { createMockOfficeInstance } = await loadTs("../demo/adapters/mockOfficeWorkspace.ts");

test("CORE-161~170 조직·부서·역할·승인·링크·권한 갱신 경계", async () => {
  const members = new Map();
  for (const [userId, organizationId, role, departments] of [
    [1,1,"editor",[3]], [2,2,"admin",[3]], [3,1,"approver",[3]],
    [4,1,"viewer",[3]], [5,1,"editor",[5]], [6,1,"admin",[3]],
  ]) members.set(userId,{userId,organizationId,role,departments,permissionVersion:1,active:true});
  const records = new Map();
  for (const [id, organizationId, visibility, departmentId] of [
    [11,1,"PRIVATE",null],[12,1,"DEPARTMENT",3],[13,1,"OFFICIAL",null],
    [14,2,"OFFICIAL",null],[15,2,"DEPARTMENT",3],[16,1,"UNKNOWN",null],
  ]) records.set(id,{id,organizationId,visibility,departmentId,authorId:1,ownerId:1,trashed:false});
  const calls = [];
  const tx = {
    member:async id=>members.get(id), access:async id=>records.get(id),
    transfer:async (id,next)=>{records.get(id).ownerId=next;},
    approve:async id=>{calls.push(["approve",id]);},
    setTrashed:async (id,value)=>{records.get(id).trashed=value;},
    workspace:{
      listDocuments:async()=>({documents:[...records.keys()].map(id=>({id}))}),
      getDocument:async id=>({document:{id},can_edit:true}),
      getDocumentBytes:async id=>{calls.push(["read",id]);},
      saveDocumentBytes:async id=>{calls.push(["save",id]);},
      updateDocument:async (id,body)=>{calls.push(["update",id,body]);},
      getOnlyOfficeConfig:async id=>{calls.push(["config",id]);},
      getDownloadUrl:()=>"/unguarded",
    },
  };
  const client = id=>createAuthorizedWorkspace(members.get(id),run=>run(tx));
  const owner=client(1), outsider=client(2), approver=client(3), viewer=client(4), other=client(5), admin=client(6);
  const ids=async api=>(await api.listDocuments()).documents.map(item=>item.id);
  assert.deepEqual(await ids(owner),[11,12,13]);
  assert.deepEqual(await ids(outsider),[14,15]);
  assert.deepEqual(await ids(other),[13]);
  assert.deepEqual(await ids(viewer),[12,13]);
  assert.equal((await viewer.getDocument(12)).can_edit,false);
  assert.equal(viewer.getDownloadUrl,undefined);
  for (const request of [
    outsider.getDocument(13), outsider.getDocumentBytes(12), outsider.deleteDocument(13),
    other.getDocumentBytes(12), admin.getDocumentBytes(11), viewer.getOnlyOfficeConfig(11),
    viewer.getDocument(999), owner.getDocument(16),
  ]) await assert.rejects(request,e=>e.status===404);
  for (const request of [
    owner.approveDocument(12), viewer.approveDocument(12), approver.saveDocumentBytes(12,new Uint8Array()),
    viewer.updateDocument(12,{is_starred:true,content:"덮어쓰기"}), viewer.getOnlyOfficeConfig(12),
    owner.transferOwnership(12,2), owner.transferOwnership(12,5), owner.transferOwnership(12,4),
    other.createDocument({visibility:"DEPARTMENT",department_id:3}), viewer.uploadDocument({}),
  ]) await assert.rejects(request,e=>e.status===403);
  assert.deepEqual(calls,[]);
  await approver.approveDocument(12);
  await admin.approveDocument(13);
  assert.deepEqual(calls,[["approve",12],["approve",13]]);
  await owner.updateDocument(12,{title:"변경",ownerId:6,organizationId:2,visibility:"OFFICIAL"});
  assert.equal(calls.at(-1)[2].ownerId,undefined);
  assert.equal(calls.at(-1)[2].visibility,undefined);
  await owner.transferOwnership(12,6);
  await assert.rejects(admin.approveDocument(12),e=>e.status===403);
  assert.deepEqual((await admin.listDocuments({scope:"mine"})).documents,[]);
  members.get(1).permissionVersion++;
  await assert.rejects(owner.getDocumentBytes(11),e=>e.status===403 && e.code==="PERMISSIONS_CHANGED");
  await assert.rejects(owner.listDocuments(),e=>e.status===403);
  const renewed=client(1);
  await renewed.getDocumentBytes(11);
  members.get(1).active=false;
  await assert.rejects(renewed.saveDocumentBytes(11,Uint8Array.of(9)),e=>e.status===403 && e.code==="PERMISSION_REVOKED");
  assert.deepEqual(calls.at(-1),["read",11]);
});

test("CORE-163~170 비공개 문서 저장·재열기·소유권 이전·휴지통", async () => {
  const instance=createMockOfficeInstance();
  const author=instance.getPort("editor"), target=instance.getPort("admin"), viewer=instance.getPort("viewer");
  const upload=await author.uploadDocument({file:new File(["본문"],"부서.txt"),visibility:"DEPARTMENT",department_id:2});
  const shared=await viewer.getDocument(upload.document.id);
  assert.equal(shared.document.department.code,"WORSHIP");
  assert.equal(shared.text_content,"본문");
  assert.equal(shared.can_edit,false);
  await assert.rejects(author.uploadDocument({file:new File(["a"],"x.txt"),visibility:"DEPARTMENT",department_id:99}),e=>e.status===403);
  const {document}=await author.createDocument({title:"개인 문서",doc_type:"TXT",visibility:"PRIVATE",content:"초기"});
  const id=document.id;
  document.created_by.id=103;
  await assert.rejects(target.getDocumentBytes(id),e=>e.status===404);
  await assert.rejects(viewer.uploadDocument({file:new File(["a"],"a.txt")}),e=>e.status===403);
  await author.updateDocument(id,{content:"저장한 본문",expected_etag:"1"});
  await author.transferOwnership(id,103);
  await assert.rejects(author.getDocument(id),e=>e.status===404);
  await assert.rejects(author.saveDocumentBytes(id,Uint8Array.of(1)),e=>e.status===404);
  const detail=await target.getDocument(id);
  assert.equal(detail.document.created_by.id,101);
  assert.equal(detail.text_content,"저장한 본문");
  await target.deleteDocument(id);
  await assert.rejects(target.getDocumentBytes(id),e=>e.status===404);
  assert.deepEqual((await target.listTrash()).documents.map(d=>d.id),[id]);
  assert.deepEqual((await author.listTrash()).documents,[]);
  await assert.rejects(viewer.listTrash(),e=>e.status===403);
  await assert.rejects(author.restoreDocument(id),e=>e.status===404);
  await assert.rejects(author.purgeDocument(id),e=>e.status===404);
  await target.restoreDocument(id);
  assert.equal(new TextDecoder().decode((await target.getDocumentBytes(id)).buffer),"저장한 본문");
  await assert.rejects(target.purgeDocument(id),e=>e.status===404);
  await target.deleteDocument(id);
  await target.purgeDocument(id);
  assert.equal(instance.listAllDocIds().includes(id),false);
});

test("CORE-167 Firebase 읽기 전용 어댑터는 변경 요청을 보내지 않는다", async () => {
  let requests=0;
  const api=createFirebaseOfficeAdapter({projectId:"test",apiKey:"test",canEdit:false,
    draftStore:createMemoryDraftStore(),fetchImpl:async()=>{requests++;throw new Error("unexpected");}});
  for (const method of ["createDocument","uploadDocument","updateDocument","saveDocumentBytes","deleteDocument","syncLocalDraft"])
    await assert.rejects(api[method](1,{}),e=>e.status===403);
  assert.equal(requests,0);
});

const {createOfficeSession} = await loadTs("../src/adapters/office/session.ts");
const sessionIdentity = {organizationId:7, userId:3, permissionVersion:2};

test("CORE-171~172 인증 전 목록·본문·다운로드 차단, 만료 세션 차단", async () => {
  let count = 0;
  const api = createHostOfficeAdapter({session:null, fetchImpl:async()=>{count++;}});
  const anonymous = createAuthorizedWorkspace(null, async()=>{count++;});
  const expired = createAuthorizedWorkspace({...sessionIdentity, expiresAt:Date.now()-1}, async()=>{count++;});
  for (const port of [api, anonymous, expired]) {
    await assert.rejects(port.listDocuments(), e=>e.status===401);
    await assert.rejects(port.getDocumentBytes(1), e=>e.status===401);
  }
  assert.equal(api.getDownloadUrl(1), undefined);
  const fb = createFirebaseOfficeAdapter({projectId:"test", apiKey:"test",getIdToken:async()=>null,
    draftStore:createMemoryDraftStore(),fetchImpl:async()=>{count++;}});
  await assert.rejects(fb.getDocumentBytes(1), e=>e.status===401);
  await assert.rejects(fb.listDocuments(), e=>e.status===401);
  assert.equal(count,0);
});

test("CORE-173~174 동시 401 조회는 단일 갱신 후 한 번만 재시도한다", async () => {
  const session=createOfficeSession(sessionIdentity);
  let refreshes=0, calls=0;
  const api=createHostOfficeAdapter({session,
    refreshSession:async()=>{refreshes++;return sessionIdentity;},
    fetchImpl:async url=>{
      calls++;
      if (calls<=2) return new Response(null,{status:401});
      return url.endsWith("/content/") ? new Response(Uint8Array.of(42)) : Response.json({documents:[]});
    }});
  const [list,file]=await Promise.all([api.listDocuments(),api.getDocumentBytes(1)]);
  assert.equal(refreshes,1);
  assert.equal(calls,4);
  assert.deepEqual(list.documents,[]);
  assert.equal(new Uint8Array(file.buffer)[0],42);
  assert.equal(session.getState(),"active");
  for (const fail of [async()=>null,async()=>{throw new Error("offline");},async()=>sessionIdentity]) {
    let attempts=0;
    const failed=createOfficeSession(sessionIdentity);
    const port=createHostOfficeAdapter({session:failed,refreshSession:fail,fetchImpl:async()=>{
      attempts++;return new Response(null,{status:401});
    }});
    await assert.rejects(port.listDocuments(),e=>e.status===401);
    assert.equal(failed.getState(),"expired");
    await assert.rejects(port.getDocumentBytes(1),e=>e.status===401);
    assert.ok(attempts<=2);
  }
});

test("CORE-175~177 로그아웃 시 진행 중인 요청 종료·계정별 초안과 로컬 버전 격리", async () => {
  const {createWorkspaceMeta}=await loadTs("../src/adapters/office/localWorkspaceMeta.ts");
  const session=createOfficeSession(sessionIdentity);
  const other=createOfficeSession({...sessionIdentity,userId:4});
  const events=[];
  const unsubscribe=session.subscribe(()=>events.push(session.getState()));
  let finish, signal;
  const api=createHostOfficeAdapter({session,fetchImpl:async (url,init)=>{
    signal=init.signal;
    return new Promise(resolve=>{finish=resolve;});
  }});
  const pending=api.getDocumentBytes(1);
  const mine=createWorkspaceMeta(api.recoveryScope);
  const theirs=createWorkspaceMeta(other.scope);
  assert.notEqual(api.recoveryScope,other.scope);
  assert.notEqual(api.recoveryScope,createOfficeSession({...sessionIdentity,organizationId:8}).scope);
  await mine.saveRevisionSnapshot({docId:1,version:1,content:"A"});
  await theirs.saveRevisionSnapshot({docId:1,version:1,content:"B"});
  session.end();
  session.end("expired");
  finish(new Response("late"));
  await assert.rejects(pending,e=>e.status===401);
  assert.equal(signal.aborted,true);
  assert.deepEqual(events,["logout"]);
  unsubscribe();
  await assert.rejects(api.listDocuments(),e=>e.status===401);
  assert.deepEqual((await theirs.listRevisionSnapshots(1)).map(x=>x.content),["B"]);
  await theirs.deleteRevisionSnapshots(1);
  const next=createWorkspaceMeta(createOfficeSession(sessionIdentity).scope);
  assert.deepEqual((await next.listRevisionSnapshots(1)).map(x=>x.content),["A"]);
  assert.deepEqual(await createWorkspaceMeta().listRevisionSnapshots(1),[]);
});

test("CORE-178 변경 요청은 CSRF 필수, 인증 실패 후 저장 자동 재전송 금지", async () => {
  let calls=0, refreshes=0;
  const session=createOfficeSession(sessionIdentity);
  const api=createHostOfficeAdapter({session,getCsrfToken:()=>"  ",fetchImpl:async()=>{calls++;}});
  for (const op of [api.createDocument({}),api.deleteDocument(1),api.updateDocument(1,{title:"변경"}),
    api.uploadDocument({file:new File(["a"],"a.txt")}),api.saveDocumentBytes(1,Uint8Array.of(1)),
    api.createTemplate({}),api.createSubmission({})]) {
    await assert.rejects(op,e=>e.code==="CSRF_REQUIRED");
  }
  assert.equal(calls,0);
  const port=createHostOfficeAdapter({session,getCsrfToken:()=>"test",
    refreshSession:async()=>{refreshes++;return sessionIdentity;},
    fetchImpl:async(url,init)=>{
      assert.equal(init.headers["X-CSRFToken"],"test");
      assert.equal(init.redirect,"error");
      calls++;
      return new Response(null,{status:401});
    }});
  await assert.rejects(port.saveDocumentBytes(7,Uint8Array.of(1)),e=>e.status===401);
  assert.equal(calls,1);
  assert.equal(refreshes,0);
  assert.equal(session.getState(),"expired");
});

test("CORE-179~180 계정 변경 및 권한 상향 재인증, 권한 철회 시 추가 저장 중단", async () => {
  for (const change of [{permissionVersion:3},{organizationId:8},{userId:9}]) {
    const session=createOfficeSession(sessionIdentity);
    let count=0;
    const api=createHostOfficeAdapter({session,refreshSession:async()=>({...sessionIdentity,...change}),
      fetchImpl:async()=>{count++;return new Response(null,{status:401});}});
    await assert.rejects(api.listDocuments(),e=>e.status===401);
    assert.equal(count,1);
    assert.equal(session.getState(),change.permissionVersion ? "permissions-changed" : "account-changed");
  }
  const session=createOfficeSession(sessionIdentity);
  let count=0;
  const api=createHostOfficeAdapter({session,getCsrfToken:()=>"test",fetchImpl:async()=>{
    count++;return Response.json({code:"PERMISSION_REVOKED"},{status:403});
  }});
  await assert.rejects(api.saveDocumentBytes(4,Uint8Array.of(2)),e=>e.status===403);
  assert.equal(session.getState(),"permissions-changed");
  await assert.rejects(api.saveDocumentBytes(4,Uint8Array.of(3)),e=>e.status===401);
  assert.equal(count,1);
});

test("CORE-173~177 Firebase 갱신 중 로그아웃하면 지연 응답이 세션을 되살리지 않는다", async () => {
  let finish, calls=0;
  const auth=createFirebaseAuthClient({projectId:"demo",apiKey:"test",storage:null,fetchImpl:async url=>{
    if (url.includes("securetoken.")) {
      calls++;
      return new Promise(resolve=>{finish=resolve;});
    }
    return Response.json({localId:"u1",idToken:"initial",refreshToken:"old",expiresIn:"1"});
  }});
  await auth.signInAnonymously();
  const tokens=Promise.allSettled([auth.getValidIdToken(),auth.getValidIdToken()]);
  auth.signOut();
  finish(Response.json({user_id:"u1",id_token:"late",refresh_token:"new",expires_in:"3600"}));
  assert.deepEqual((await tokens).map(t=>t.status),["rejected","rejected"]);
  assert.equal(calls,1);
  assert.equal(auth.getCurrentUser(),null);
});

const library = await loadTs("../src/adapters/office/fileLibrary.ts");

test("CORE-191~194 기존 분류 이전·중첩 이동·이름 변경·삭제",()=>{
  let state=library.initialLibrary(["교육","재정"],{1:"교육"},{2:{trashedAt:"2026-12-28"}});
  assert.equal(state.trash[2],"2026-12-28");
  state=library.editFolder(state,"","주보","f1");
  state=library.editFolder(state,"f1","교육부","f2");
  assert.equal(library.folderPath(state.folders,"f3"),"재정 / 교육부 / 주보");
  assert.equal(state.assigned[1],"f1");
  assert.throws(()=>library.editFolder(state,"f2","재정","f3"),/하위/);
  assert.throws(()=>library.editFolder(state,"f1","교육부","f1"),/자기/);
  assert.throws(()=>library.editFolder(state,""," 주보 ","f1"),/같은/);
  assert.throws(()=>library.editFolder(state,"","a/b",""),/경로/);
  assert.throws(()=>library.removeFolder(state,"f1"),/하위/);
  state=library.removeFolder(library.removeFolder(state,"f3"),"f1");
  assert.equal(state.assigned[1],undefined);
  assert.deepEqual(state.history[0].ids,[1]);
  assert.equal(state.history[0].detail,"재정 / 교육부");
});

test("CORE-195~200 일괄 이동·휴지통 부분 실패·복원과 태그 보존",async()=>{
  let state=library.initialLibrary(["교육"],{},{});
  state=library.changeFiles(state,"move",[1,2],"f1");
  state=library.changeFiles(state,"tag",[2]," 예배 , 공지 , 예배");
  state=library.changeFiles(state,"trash",[1,2]);
  const calls=[];
  const result=await library.applyToFiles([1,2,1],async id=>{
    calls.push(id);
    if (id===2) throw new Error("권한 없음");
  });
  assert.deepEqual(calls,[1,2]);
  assert.deepEqual(result.failed,[2]);
  state=library.changeFiles(state,"purge",result.succeeded);
  assert.equal(state.assigned[1],undefined);
  assert.ok(state.trash[2]);
  state=library.changeFiles(state,"restore",[2]);
  assert.equal(state.assigned[2],"f1");
  assert.deepEqual(state.tags[2],["예배","공지"]);
  assert.throws(()=>library.changeFiles(state,"tag",[2],"a".repeat(31)),/30/);
  state=library.changeFiles(state,"forget",[2]);
  const documents=[{id:2,updated_at:"2026-12-28"}];
  assert.deepEqual(library.recentDocuments(state,documents),[]);
  assert.equal(state.assigned[2],"f1");
  assert.equal(state.history[0].action,"최근 목록 제거");
  state.recent[2]="2026-12-29";
  assert.deepEqual(library.recentDocuments(state,documents),documents);
});

test("CORE-201~210 권한별 검색, 현지 날짜, 정렬과 페이지 경계", async () => {
  const {defaultQuery,searchDocuments}=await loadTs("../src/adapters/office/documentSearch.ts");
  const instance=createMockOfficeInstance();
  const admin=instance.getPort("admin"), viewer=instance.getPort("viewer");
  const {document:hidden}=await admin.createDocument({title:"비공개계획",doc_type:"TXT",visibility:"PRIVATE",content:"본문"});
  const visible=(await viewer.listDocuments()).documents;
  const result=searchDocuments(visible,{...defaultQuery,title:hidden.title});
  assert.equal(result.total,0);
  assert.ok(!result.authors.some(([id])=>id===hidden.created_by.id));
  const docs=[10,2,3,4,5,6].map(i=>({...visible[0],id:i,title:"계획ABC"+i,
    doc_type:i===3?"TXT":"MD",is_starred:i<=4,file_size:i*100,
    updated_at:new Date(2026,11,i,23,59,59).toISOString()}));
  const run=patch=>searchDocuments(docs,{...defaultQuery,...patch});
  const ids=patch=>run(patch).rows.map(d=>d.id);
  assert.deepEqual(ids({title:"  획abc ".normalize("NFD"),format:"HTML,MD,TXT",
    author:String(docs[0].created_by.id),department:String(docs[0].department.id),
    from:"2026-12-03",to:"2026-12-04",starred:true}),[3,4]);
  assert.deepEqual(ids({format:"TXT"}),[3]);
  assert.deepEqual(ids({department:"none"}),[]);
  assert.deepEqual(ids({author:"9999"}),[]);
  assert.equal(run({from:"2026-12-03",to:"2026-12-02"}).invalidRange,true);
  for(const key of ["title","size","date"]){
    assert.deepEqual(ids({order:key+"-asc"}),[2,3,4,5,6,10]);
    assert.deepEqual(ids({order:key+"-desc"}),[10,6,5,4,3,2]);
  }
  assert.deepEqual(ids({page:99,size:5}),[6]);
  assert.deepEqual(ids({}),[10,2,3,4,5,6]);
});

test("CORE-211~215 메모와 복원 사유 보존, 문서별 최신 15건",async()=>{
  const {createWorkspaceMeta}=await loadTs("../src/adapters/office/localWorkspaceMeta.ts");
  const meta=createWorkspaceMeta("history-test");
  const record={docId:42,createdAt:"2026-12-28",encoding:"utf8",fileSize:1,note:"복원 · 사유",content:"a"};
  for(let version=1;version<=17;version++) await meta.saveRevisionSnapshot({...record,version});
  const rows=await meta.listRevisionSnapshots(42);
  assert.equal(rows.length,15);
  assert.equal(rows.at(-1).version,3);
  await meta.updateRevisionMemo(rows[0]," 검토본 ");
  await meta.saveRevisionSnapshot({...record,version:17,note:"열기"});
  const [saved]=await meta.listRevisionSnapshots(42);
  assert.equal(saved.memo,"검토본");
  assert.equal(saved.note,record.note);
  await assert.rejects(meta.updateRevisionMemo({...saved,version:1},"만료"),/변경/);
  await meta.deleteRevisionSnapshots(42);
});

test("CORE-216~220 고정본 무결성, 변경·중복 상신 거부 및 취소 정책",async()=>{
  const {freezeApproval,verifyApproval}=await loadTs("../src/adapters/office/approval.ts");
  const {createDemoApprovals}=await loadTs("../demo/adapters/demoApprovals.ts");
  const instance=createMockOfficeInstance();
  const api=instance.getPort("editor");
  const {document:doc}=await api.createDocument({title:"검토",doc_type:"TXT",content:"원본",visibility:"PRIVATE"});
  const port=createDemoApprovals(api);
  const copy=await freezeApproval(api,doc);
  await assert.rejects(freezeApproval(instance.getPort("viewer"),doc));
  await port.submit(copy);
  await assert.rejects(port.submit(copy));
  const pending=await port.get(doc.id);
  await api.updateDocument(doc.id,{content:"변경",expected_etag:doc.remote_etag});
  await assert.rejects(freezeApproval(api,doc));
  assert.equal(new TextDecoder().decode((await verifyApproval(pending,doc.id)).bytes),"원본");
  pending.bytes[0]^=1;
  await assert.rejects(verifyApproval(pending,doc.id));
  await assert.rejects(port.cancel(doc.id,"다른 요청"));
  await port.cancel(doc.id,pending.id);
  assert.equal(await port.get(doc.id),null);
  await assert.rejects(port.submit(copy));
  const approved=createDemoApprovals(api,true);
  await approved.submit(await freezeApproval(api,(await api.getDocument(doc.id)).document));
  const record=await approved.get(doc.id);
  assert.equal(record.status,"approved");
  assert.equal(record.canCancel,false);
  await assert.rejects(approved.cancel(doc.id,record.id));
});

const { compareOfficeEdits, readEditDetail, createRemoteInbox, retryOfficeRead } =
  await loadTs("../src/adapters/office/concurrentEdits.ts");

test("CORE-261~270 공통 기준의 편집 비교는 양쪽에서 같은 판정을 반환한다", () => {
  const revision = edit => ({documentId:"doc", base:"v1", edit});
  const check = (a,b,result) => {
    assert.equal(compareOfficeEdits(revision(a),revision(b)),result);
    assert.equal(compareOfficeEdits(revision(b),revision(a)),result);
  };
  const insert = {kind:"insert",paragraphId:"p",offset:2};
  const del = {kind:"delete",paragraphId:"p",start:1,end:4};
  check(insert, insert, "paragraph");
  check(insert, {...insert,paragraphId:"q"}, "independent");
  check(del, insert, "overlap");
  check(del, {...del,start:3,end:6}, "overlap");
  check(del, {...del,start:4,end:6}, "independent");
  check(del, {...del,start:5}, "stale");
  const cell = {kind:"cell",sheetId:"s",address:"$a$1",value:1};
  check(cell, {...cell,address:"A1",value:"1"}, "cell");
  check(cell, {...cell,address:"A1"}, "equivalent");
  check(cell, {...cell,address:"B1"}, "separate");
  check(cell, {...cell,sheetId:"other"}, "separate");
  check(cell, {...cell,address:"XFE1"}, "stale");
  const move = {kind:"move",slideId:"a",objectId:"o",x:1,y:1};
  const remove = {kind:"deleteSlide",slideId:"a"};
  const order = {kind:"reorder",order:["a","b"]};
  check(move, {...move,y:2}, "move");
  check(move, {...move,slideId:"b"}, "independent");
  check(remove, move, "removed");
  check(remove, remove, "equivalent");
  check(remove, order, "removed");
  check(order, {...order,order:["b","a"]}, "order");
  assert.equal(compareOfficeEdits(revision(move),{...revision(move),base:"v2"}),"stale");
  assert.equal(readEditDetail({editDetail:"__proto__"}),undefined);
  assert.equal(readEditDetail({editDetail:"move"}),"move");
});

test("CORE-261~270 원격 수신 순서와 중복 제거, 스트림 격리 및 재동기화", () => {
  const receive = createRemoteInbox("doc:v1", 5);
  const msg = (sequence,id=String(sequence)) => ({stream:"doc:v1",sequence,id,value:sequence});
  assert.equal(receive({...msg(6),stream:"other"}).status,"foreign");
  assert.equal(receive(msg(8)).status,"gap");
  assert.equal(receive(msg(8)).status,"duplicate");
  assert.equal(receive(msg(7,"6")).cursor,5);
  assert.deepEqual(receive(msg(6)),{status:"current",cursor:8,ready:[6,8]});
  assert.deepEqual(receive(msg(6)).ready,[]);
  assert.equal(receive(msg(300)).status,"resync");
  assert.equal(receive(msg(9)).status,"resync");
  const second = createRemoteInbox("doc:v1");
  second(msg(2));
  assert.equal(second(msg(2,"other")).status,"resync");
});

test("CORE-261~270 원본 읽기 재시도는 지수 지연과 횟수 제한, 취소 및 권한 오류를 준수한다", async () => {
  const controller = new AbortController();
  const delays = [];
  const pause = async ms => delays.push(ms);
  const fail = async () => {throw Object.assign(new Error("offline"),{status:503});};
  await assert.rejects(retryOfficeRead(fail,controller.signal,pause),/offline/);
  assert.equal(delays.length,3);
  delays.forEach((ms,i)=>assert.ok(ms >= 250*2**i && ms < 500*2**i));
  for (const status of [403,404,409,412]) {
    await assert.rejects(retryOfficeRead(async () => {throw {status};},controller.signal,pause));
  }
  assert.equal(delays.length,3);
  let calls = 0;
  assert.equal(await retryOfficeRead(async () => ++calls === 1 ? fail() : "ok",controller.signal,pause),"ok");
  const pending = retryOfficeRead(fail, controller.signal);
  controller.abort();
  await assert.rejects(pending,{name:"AbortError"});
});

const { createOfficePresence } = await loadTs("../src/adapters/office/collaboration.ts");
const editorWindow = {sessionId:"a",userId:"user",name:"참가자",role:"editor",selection:"A1",idleMs:0};
const viewerWindow = {...editorWindow,sessionId:"b",role:"viewer",idleMs:119000};
const presencePacket = (sequence, ...participants) => ({documentId:42,version:1,sequence,participants});

test("CORE-271~280 창별 권한, 유휴 만료, 재정렬 후 색상과 이름 및 선택 변경", () => {
  let now = 0;
  const session = createOfficePresence(42,1,()=>now);
  const first = session.receive(presencePacket(1,viewerWindow,editorWindow));
  assert.deepEqual(first.members.map(m=>m.role),["editor","viewer"]);
  assert.notEqual(first.members[0].color,first.members[1].color);
  now = 1000;
  assert.deepEqual(session.expire().members.map(m=>m.sessionId),["a"]);
  const renamed = {...editorWindow,name:"수정한 이름",role:"viewer",selection:null};
  const second = session.receive(presencePacket(2,renamed,{...viewerWindow,idleMs:120000}));
  assert.equal(second.members.length,1);
  assert.equal(second.members[0].color,first.members[0].color);
  assert.equal(second.members[0].name,renamed.name);
  assert.equal(second.members[0].selection,null);
  assert.equal(second.members[0].role,"viewer");
  assert.deepEqual(session.receive(presencePacket(3)).members,[]);
  now += 120000;
  assert.equal(session.expire().members.length,0);
});

test("CORE-271~280 다른 문서와 이전 순번 격리, 비정상 메시지 및 버전 불일치 후 복구", () => {
  const session = createOfficePresence(42,1);
  const before = session.receive(presencePacket(1,editorWindow));
  assert.equal(session.receive({...presencePacket(10),documentId:2}),before);
  assert.equal(session.receive(presencePacket(0)),before);
  for (const invalid of [null,{},presencePacket(4,editorWindow,editorWindow),presencePacket(-1),
    ...[{name:" "},{name:"x\n"},{role:"owner"},{selection:{}},{idleMs:-1},{sessionId:""}]
      .map(fields=>presencePacket(4,{...editorWindow,...fields}))]) {
    const state = session.receive(invalid);
    assert.equal(state.status,"invalid");
    assert.equal(state.sequence,1);
    assert.equal(state.members.length,0);
  }
  const mismatch = session.receive({...presencePacket(2,editorWindow),version:2});
  assert.equal(mismatch.status,"mismatch");
  assert.equal(mismatch.members.length,0);
  assert.equal(session.receive(presencePacket(3,editorWindow)).status,"online");
  assert.deepEqual(session.disconnect().members,[]);
  assert.equal(session.receive(presencePacket(3,editorWindow)).status,"offline");
  assert.equal(session.receive(presencePacket(4,viewerWindow)).status,"online");
});

const { inspectWithWorker, InspectionTimeout, canRetryEngine } =
  await loadTs("../src/adapters/office/engineLifecycle.ts");

test("CORE-281~290 초기화 오류만 준비 전에 한 번 재시도한다", () => {
  const error = new Error("WebAssembly.instantiate failed");
  assert.equal(canRetryEngine(error,false,0),true);
  assert.equal(canRetryEngine(error,false,1),false);
  assert.equal(canRetryEngine(error,true,0),false);
  assert.equal(canRetryEngine(new Error("Invalid file"),false,0),false);
});

test("CORE-281~290 응답, 오류, 시간 초과와 취소 모두 검사 Worker를 한 번 종료한다", async () => {
  for (const mode of ["ok","fail","timeout","cancel","throw","invalid"]) {
    let count = 0;
    const controller = new AbortController();
    const worker = {
      terminate(){count++;},
      postMessage(){
        if (mode==="ok") this.onmessage({data:null});
        if (mode==="fail") this.onmessageerror();
        if (mode==="cancel") controller.abort();
        if (mode==="throw") throw new Error("clone");
        if (mode==="invalid") this.onmessage({data:42});
      },
    };
    const result = inspectWithWorker(()=>worker,{},controller.signal,5);
    if (mode==="ok") assert.equal(await result,null);
    else if (mode==="timeout") await assert.rejects(result,InspectionTimeout);
    else if (mode==="cancel") await assert.rejects(result,{name:"AbortError"});
    else await assert.rejects(result);
    assert.equal(count,1);
    assert.equal(worker.onmessage,null);
    assert.equal(worker.onmessageerror,null);
    assert.equal(worker.onerror,null);
  }
});

test("CORE-281~290 패키지와 워크스페이스는 편집기별 동적 import를 사용한다", async () => {
  for (const file of ["LazyOfficePanels","HanabokOfficeWorkspace"]) {
    const source = await readFile(new URL("../src/components/"+file+".tsx",import.meta.url),"utf8");
    for (const panel of ["DocxEditorPanel","SpreadsheetPanel","PptxEditorPanel"])
      assert.ok(source.includes('lazy(() => import("./'+panel+'"))'));
  }
  const entry = await readFile(new URL("../src/index.ts",import.meta.url),"utf8");
  assert.doesNotMatch(entry,/default as (DocxEditorPanel|SpreadsheetPanel|PptxEditorPanel)/);
});
