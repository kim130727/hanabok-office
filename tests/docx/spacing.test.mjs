import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";
const {encodeSpacing,emptySpacing,changesLine,spacingTargets}=await importTsModule("src/adapters/office/docxSpacing.ts");
const encode=patch=>encodeSpacing({...emptySpacing,...patch});

test("DOCX-341~343,347 상속, 유지, 명시적 해제 및 켜기를 구분",()=>{
  const fields={contextual:"inherit",before:"",after:"0",grid:"1"};
  for (const [name,value] of Object.entries(fields)) assert.equal(encode(fields)[name],value);
  assert.throws(()=>encode({before:"true"}));
});
test("DOCX-344~346 줄 높이 기준과 배수의 단위 및 경계",()=>{
  assert.equal(encode({rule:"exact",height:"14.05"}).line,"281");
  assert.equal(encode({rule:"atLeast",height:"18"}).line,"360");
  assert.equal(encode({rule:"auto",height:"1.15"}).line,"276");
  for (const height of ["","0","-2","18.001","1585","Infinity"]) assert.throws(()=>encode({rule:"exact",height}));
  for (const height of ["0.49","1.001","11"]) assert.throws(()=>encode({rule:"auto",height}));
});
test("DOCX-348 직접 지정한 문단은 줄 높이만 제외하고 구역 경계 보호",()=>{
  const rows=[{block:0,direct:true},{block:0,direct:false},{block:1,direct:false}];
  const draft={...emptySpacing,rule:"auto",height:"1.5",except:true};
  assert.deepEqual(spacingTargets(rows,0,1,draft),[rows[1]]);
  assert.deepEqual(spacingTargets(rows,0,1,{...draft,before:"0"}),rows.slice(0,2));
  assert.equal(changesLine("auto",true,true),false);
  assert.equal(changesLine("auto",true,false),true);
  assert.equal(changesLine("inherit",false,true),true);
  for (const [from,to] of [[0,2],[1,0],[-1,0],[0,3]]) assert.throws(()=>spacingTargets(rows,from,to,draft));
});
test("DOCX-349~350 음수 들여쓰기와 0, 정렬 범위",()=>{
  assert.equal(encode({left:"-12.5"}).left,"-250");
  assert.equal(encode({right:"0"}).right,"0");
  assert.equal(encode({align:"both"}).align,"both");
  assert.throws(()=>encode({left:"-1584.05"}));
  assert.throws(()=>encode({align:"toString"}));
});
