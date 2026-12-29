import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";

const {empty,check,duplicates,lockValue,readLock,lengthOf,freeId}=await importTsModule("src/adapters/office/docxControls.ts");
const draft={...empty(),tag:"부서"};
test("DOCX-601~603 빈 값에 표시되는 문구와 기본값은 필수 입력을 대신하지 않음",()=>{
  const d={...draft,placeholder:"입력",initial:"값",required:true};
  assert.throws(()=>check(d));
  assert.throws(()=>check({...d,values:["  "]}));
  assert.doesNotThrow(()=>check({...d,values:[d.initial]}));
});
test("DOCX-604 글자 단위로 실제 값과 기본값 검사",()=>{
  const v="한👨‍👩‍👧e\u0301";
  assert.equal(lengthOf(v),3);
  assert.doesNotThrow(()=>check({...draft,values:[v],limit:"3"}));
  assert.throws(()=>check({...draft,initial:v,limit:"2"}));
  for (const limit of ["0","-1","2.5","32768"]) assert.throws(()=>check({...draft,limit}));
});
test("DOCX-605 태그 중복 비교와 ID 충돌 방지",()=>{
  assert.equal(duplicates(["부서","부서 ".normalize("NFD"),"번호"],{...draft,target:0}),1);
  assert.equal(duplicates([""],{...draft,tag:""}),0);
  const next=freeId(["1","3","-4"]);
  assert.deepEqual([next(),next()],["2","4"]);
});
test("DOCX-606~608 잠금 조합과 읽기 전용 입력 보호",()=>{
  for (const v of ["unlocked","sdtLocked","contentLocked","sdtContentLocked"]) assert.equal(lockValue(readLock(v)),v);
  assert.throws(()=>readLock("unknown"));
  assert.throws(()=>check({...draft,values:["바꿈"]},{...draft,readOnly:true}));
});
test("DOCX-609 반복 항목 전체에 정책 적용, 잠긴 항목과 마지막 항목 보존",()=>{
  const d={...draft,kind:"repeat",values:["가","나"],required:true};
  assert.doesNotThrow(()=>check(d));
  assert.throws(()=>check({...d,values:["가",""]}));
  assert.throws(()=>check({...d,values:[]}));
  assert.throws(()=>check({...d,values:["가"]},{...d,allowDelete:false}));
});
