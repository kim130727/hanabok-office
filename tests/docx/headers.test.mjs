import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";
const {initial,validateStory,available,pageCode,pageRuns,variant}=await importTsModule("src/adapters/office/docxHeaderFooter.ts");
const check=patch=>validateStory({...initial,...patch},4000);
test("DOCX-391,398 기본·홀수 이미지 너비와 비율 검사",()=>{
  assert.equal(variant("odd"),"default");
  assert.equal(variant("even"),"even");
  const picture={width:4,height:3};
  check({picture,width:"200"});
  assert.throws(()=>check({picture,width:"201"}));
  assert.throws(()=>check({picture:{width:1,height:90}}));
  assert.throws(()=>check({width:"1"}));
});
test("DOCX-392~394,399 영역별 삽입과 입력 검사",()=>{
  for(const action of ["table","tabs","text"]) {
    assert.equal(available("header",action),false);
    assert.throws(()=>check({kind:"footer",action}));
    check({kind:"footer",action,cells:["가","나","다"]});
  }
  check({action:"field",field:"NUMPAGES"});
  assert.throws(()=>check({action:"field",field:"UNKNOWN"}));
});
test("DOCX-395~396,400 첫 구역 연결 및 잘못된 대상 차단",()=>{
  assert.throws(()=>check({action:"previous"}));
  check({action:"previous",kind:"footer",index:1});
  assert.throws(()=>check({action:"remove",kind:"footer"}));
  assert.throws(()=>check({action:"link",cells:["\u0001","",""]}));
});
test("DOCX-397 PAGE만 숨기고 전체 쪽 수와 일반 숫자 보존",()=>{
  assert.equal(pageCode(" PAGE \\* MERGEFORMAT "),true);
  for(const s of ["PAGEREF","1","SECTIONPAGES","NUMPAGES"]) assert.equal(pageCode(s),false);
  const runs=["begin","PA","GE ","separate","1","end"].map(v=>({code:v==="PA"||v==="GE "?v:"",marker:v}));
  assert.deepEqual([...pageRuns([{code:"",marker:""},...runs])],[1,2,3,4,5,6]);
  assert.throws(()=>pageRuns(runs.slice(0,4)));
  assert.throws(()=>pageRuns([runs[0],...runs]));
});
