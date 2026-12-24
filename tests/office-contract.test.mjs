import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";

async function loadTs(relPath) {
  const source = await readFile(new URL(relPath, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  });
  return import("data:text/javascript;base64," + Buffer.from(outputText).toString("base64"));
}

const { createOfficeDemo } = await loadTs("../demo/adapters/demo.ts");
const { createHostOfficeAdapter, createHostOfficeFilePort, OfficeHttpError } = await loadTs(
  "../src/adapters/office/hostHttpAdapter.ts",
);
const { createFirebaseOfficeAdapter, readFirebaseConfigFromEnv } = await loadTs(
  "../demo/adapters/firebaseOfficeAdapter.ts",
);

test("office demo keeps a private byte copy and rejects a stale save", async () => {
  const file = createOfficeDemo(Uint8Array.of(1));
  const { etag } = await file.read();
  const edit = Uint8Array.of(2);
  await file.save(edit, etag);
  edit[0] = 3;
  await assert.rejects(file.save(edit, etag), /CONFLICT/);
  assert.deepEqual(new Uint8Array((await file.read()).buffer), Uint8Array.of(2));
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

test("firebaseOfficeAdapter reads env config and enforces ETag 409 CONFLICT on save", async () => {
  assert.equal(readFirebaseConfigFromEnv({}), null);
  const cfg = readFirebaseConfigFromEnv({
    VITE_FIREBASE_PROJECT_ID: "demo-proj",
    VITE_FIREBASE_STORAGE_BUCKET: "demo-proj.firebasestorage.app",
    VITE_FIREBASE_API_KEY: "test-key",
  });
  assert.equal(cfg?.projectId, "demo-proj");

  const docs = new Map();
  const blobs = new Map();
  const fakeFetch = async (url, init = {}) => {
    const u = String(url);
    const method = init.method || "GET";
    if (u.includes("firebasestorage.googleapis.com")) {
      if (method === "POST") {
        const name = new URL(u).searchParams.get("name");
        blobs.set(name, new Uint8Array(init.body));
        return new Response(JSON.stringify({ name }), { status: 200 });
      }
      if (method === "GET") {
        const key = decodeURIComponent(u.split("/o/")[1].split("?")[0]);
        const bytes = blobs.get(key);
        if (!bytes) return new Response("not found", { status: 404 });
        return new Response(bytes, { status: 200 });
      }
      return new Response(null, { status: 204 });
    }
    // Firestore REST
    const pathPart = u.split("?")[0];
    const id = pathPart.split("/").pop();
    if (method === "PATCH") {
      const body = JSON.parse(init.body);
      docs.set(id, body);
      return new Response(JSON.stringify(body), { status: 200 });
    }
    if (method === "GET") {
      if (docs.has(id)) {
        return new Response(JSON.stringify(docs.get(id)), { status: 200 });
      }
      return new Response(JSON.stringify({ documents: Array.from(docs.values()) }), { status: 200 });
    }
    return new Response(null, { status: 200 });
  };

  const api = createFirebaseOfficeAdapter({ ...cfg, fetchImpl: fakeFetch });
  const { document: created } = await api.createDocument({
    title: "주보 초안",
    doc_type: "DOCX",
    visibility: "OFFICIAL",
  });
  assert.equal(created.version, 1);
  assert.equal(created.remote_etag, "v1");

  const { document: saved } = await api.saveDocumentBytes(created.id, Uint8Array.of(1, 2, 3), {
    expectedEtag: "v1",
  });
  assert.equal(saved.version, 2);
  assert.equal(saved.remote_etag, "v2");

  await assert.rejects(
    api.saveDocumentBytes(created.id, Uint8Array.of(9), { expectedEtag: "v1" }),
    (err) => err.status === 409 && err.code === "CONFLICT",
  );
});
