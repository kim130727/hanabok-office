import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";
const {numberedLines,encodeRule,defaultRule,sameRule}=await importTsModule("src/adapters/office/docxLineNumbers.ts");
const rows=[[0,0,0],[0,0,0],[1,0,1],[1,1,2],[2,1,3]].map(([page,section,paragraph])=>({page,section,paragraph}));
const labels=(rules,hidden=[])=>numberedLines(rows,rules,new Set(hidden)).map(l=>l.label);
const rule=patch=>({...defaultRule,...patch});

test("DOCX-371~374 구역·페이지 경계와 연속 번호",()=>{
  assert.deepEqual(labels([defaultRule,defaultRule]),["1","2","3","4","5"]);
  const page=rule({restart:"newPage"});
  assert.deepEqual(labels([page,page]),["1","2","1","2","1"]);
  assert.deepEqual(labels([null,rule({restart:"newSection",start:"5"})]),["","","","5","6"]);
  assert.deepEqual(labels([defaultRule,rule({restart:"newSection"})]),["1","2","3","1","2"]);
  assert.equal(sameRule(null,defaultRule),false);
});
test("DOCX-375~377 Word 시작 오프셋, 표시할 배수, 1/20pt 거리",()=>{
  const r=rule({start:"3",every:"2",distance:"12.05"});
  assert.deepEqual(encodeRule(r),{restart:"continuous",start:"2",countBy:"2",distance:"241"});
  assert.deepEqual(labels([r,r]),["","4","","6",""]);
  assert.equal(encodeRule(defaultRule).distance,"");
  assert.equal(encodeRule(rule({distance:"0"})).distance,"0");
  for(const patch of [{start:"0"},{start:"32769"},{every:"101"},{every:"0"},{distance:"-1"},{distance:"0.01"},{restart:"other"}])
    assert.throws(()=>encodeRule(rule(patch)));
});
test("DOCX-378 숨긴 문단의 모든 줄을 건너뛰고 번호 연결",()=>{
  assert.deepEqual(labels([defaultRule,defaultRule],[0]),["","","1","2","3"]);
});
test("DOCX-379~380 인쇄 좌표 유지와 표 한 줄 집계",()=>{
  const r=rule({distance:"8"});
  const result=numberedLines([{...rows[0],paragraph:-1},{...rows[1],y:27}],[r],new Set());
  assert.equal(result.length,1);
  assert.equal(result[0].label,"2");
  assert.equal(result[0].gap,8);
  assert.equal(result[0].y,27);
});
