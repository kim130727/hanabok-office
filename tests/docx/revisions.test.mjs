import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";

const {authorName,newIds,visible,step,splitOffset,mergeState}=await importTsModule("src/adapters/office/docxRevisions.ts");

test("DOCX-581 작성자 이름 검사",()=>{
  assert.equal(authorName("  검토자 B  "),"검토자 B");
  for (const s of ["  ","\u0000","a".repeat(81)]) assert.throws(()=>authorName(s));
});
test("DOCX-583~585 기존 ID와 충돌하지 않는 추적 번호",()=>{
  const id=newIds(["1","02","4","9"]);
  assert.deepEqual([id(),id(),id()],["3","5","6"]);
  const pair=newIds(["2","5"],true);
  assert.deepEqual([pair(),pair()],["3","4"]);
});
test("DOCX-585 병합 상태 복원",()=>{
  assert.deepEqual(["rest","cont",""].map(mergeState),["restart","continue",""]);
  assert.throws(()=>mergeState("invalid"));
});
test("DOCX-586 한글, 결합 문자, 이모지 중간에서 문단을 나누지 않음",()=>{
  const value="가👨‍👩‍👧e\u0301다";
  assert.equal(value.slice(0,splitOffset(value,3)),"가👨‍👩‍👧e\u0301");
  for (const i of [0,1.2,4,5]) assert.throws(()=>splitOffset(value,i));
});
test("DOCX-589~590 동명이 아닌 작성자를 구분하고 필터 안에서 양방향 탐색",()=>{
  const list=["A","a","A",""].map(author=>({author}));
  assert.deepEqual(visible(list,null),[0,1,2,3]);
  assert.deepEqual(visible(list,""),[3]);
  const ids=visible(list,"A");
  assert.deepEqual(ids,[0,2]);
  assert.equal(step(ids,2,1),0);
  assert.equal(step(ids,0,-1),2);
  assert.equal(step([],1,-1),-1);
});
