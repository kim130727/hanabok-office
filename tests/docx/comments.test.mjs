import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";

const {boundaries,offsets,message,overlaps,selectedComments}=await importTsModule("src/adapters/office/docxComments.ts");
const draft={mode:"range",start:1,end:3,first:0,last:1};
test("DOCX-591~592 삽입점과 범위는 결합 문자와 이모지를 분리하지 않음",()=>{
  const value="한👨‍👩‍👧e\u0301끝";
  assert.equal(boundaries(value).length,5);
  const [a,b]=offsets(value,value,draft);
  assert.equal(value.slice(a,b),"👨‍👩‍👧e\u0301");
  assert.deepEqual(offsets(value,value,{...draft,mode:"point"}),[1,1]);
  for(const end of [0,1,2.5,5]) assert.throws(()=>offsets(value,value,{...draft,end}));
});
test("DOCX-593 여러 문단의 순서와 끝 위치 검사",()=>{
  const d={...draft,mode:"multi"};
  assert.deepEqual(offsets("한","둘째 문단",d),[1,3]);
  assert.throws(()=>offsets("한","끝",d));
  assert.throws(()=>offsets("한","둘째 문단",{...d,last:0}));
});
test("DOCX-595~596 중첩 범위, 경계와 삽입점 구분",()=>{
  const r=(start,end)=>({start,end});
  assert.equal(overlaps(r(1,3),r(0,4)),true);
  assert.equal(overlaps(r(1,3),r(3,5)),false);
  assert.equal(overlaps(r(1,3),r(2,2)),true);
  assert.equal(overlaps(r(1,1),r(2,2)),false);
});
test("DOCX-597 댓글 본문을 여러 줄로 저장하고 제어 문자를 차단",()=>{
  assert.equal(message(" 첫 줄\r\n둘째 줄 "),"첫 줄\n둘째 줄");
  for(const s of [" ","\u0001","x".repeat(4001)]) assert.throws(()=>message(s));
});
test("DOCX-599 인쇄 선택에서 답글을 임의로 포함하지 않음",()=>{
  const items=[{id:"0"},{id:"1",parent:"0"}],ids=new Set(["0"]);
  assert.deepEqual(selectedComments(items,"selected",ids),[items[0]]);
  assert.deepEqual(selectedComments(items,"none",ids),[]);
  assert.deepEqual(selectedComments(items,"all",ids),items);
});
