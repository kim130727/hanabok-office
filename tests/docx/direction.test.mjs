import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";

const {directionSegments}=await importTsModule("src/adapters/office/directionSegments.ts");
test("DOCX-273~274 숫자, 라틴 문자 및 괄호의 논리 순서 보존",()=>{
  for (const [text,command] of [["العربية (١٢٣) 42","docx.273"],["שלום [ABC]","docx.274"]]) {
    const spans=directionSegments(text);
    assert.equal(spans[0].command,command);
    assert.equal(spans.map(s=>s.text).join(""),text);
    assert.equal(spans.filter(s=>s.command==="docx.277").length,2);
  }
});
test("DOCX-275~278 전각 괄호와 결합 문자, 방향 제어 문자 보존",()=>{
  const text="（세로） Á 👩‍💻 \u2067שלום\u2069";
  const spans=directionSegments(text);
  assert.equal(spans.map(s=>s.text).join(""),text);
  assert.deepEqual(spans.filter(s=>s.command==="docx.277").map(s=>s.text),["（","）"]);
  assert.deepEqual(directionSegments(""),[]);
});
