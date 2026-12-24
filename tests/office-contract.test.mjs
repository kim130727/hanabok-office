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
