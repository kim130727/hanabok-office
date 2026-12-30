import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";
const {defaultPlacement,placementChanged,placementPreview,toUnits,readPosition}=await importTsModule("src/adapters/office/docxFloatTable.ts");
const box={width:12000,height:16000,left:1400,right:1400,top:1000,bottom:1000,tableWidth:4000,tableHeight:2400};
const floating={...defaultPlacement,floating:true};
const layout=d=>placementPreview(box,{...floating,...d});
test("DOCX-411~413 인라인 전환과 본문 간격",()=>{
  assert.equal(placementPreview(box,defaultPlacement),null);
  assert.equal(placementChanged(defaultPlacement,{...defaultPlacement,x:"12"}),false);
  assert.equal(placementChanged(floating,defaultPlacement),true);
  assert.equal(placementChanged(defaultPlacement,floating),true);
  assert.equal(toUnits("9"),180);
  assert.equal(toUnits("0"),0);
  for(const v of ["","-1","1638.4","0.01"]) assert.throws(()=>toUnits(v));
});
test("DOCX-414~415 Word의 1/20pt 위치 보정과 경계",()=>{
  assert.equal(toUnits("0",true),1);
  assert.equal(toUnits("12.05",true),242);
  assert.equal(toUnits("1638.3",true),32767);
  for (const n of ["0","0.05","12.05","1638.3"]) assert.equal(readPosition(String(toUnits(n,true))),n);
  for(const v of ["-0.05","1638.35","1.23","NaN"]) assert.throws(()=>toUnits(v,true));
  assert.throws(()=>layout({x:"601"}),/용지/);
  assert.throws(()=>layout({y:"801"}),/용지/);
});
test("DOCX-416~417 용지와 여백 원점 및 상대 정렬",()=>{
  assert.equal(layout({horizontal:"page",x:"10"}).x,200);
  assert.equal(layout({horizontal:"margin",x:"10"}).x,1600);
  assert.equal(layout({vertical:"page",y:"25"}).y,500);
  assert.equal(layout({vertical:"margin",y:"25"}).y,1500);
  assert.equal(layout({xAlign:"center"}).x,4000);
  assert.equal(layout({vertical:"margin",yAlign:"bottom"}).y,12600);
  assert.throws(()=>layout({vertical:"text",yAlign:"center"}));
});
test("DOCX-418~419 겹침 방지와 앵커 변경 감지",()=>{
  assert.equal(placementChanged(floating,{...floating}),false);
  assert.equal(placementChanged(floating,{...floating,avoid:false}),true);
  assert.equal(placementChanged(floating,{...floating,anchor:"0"}),true);
});
test("DOCX-420 표 옆에 남는 본문 폭과 간격",()=>{
  const result=layout({x:"100",gap:{left:"5",right:"10",top:"3",bottom:"4"}});
  assert.equal(result.flowLeft,1900);
  assert.equal(result.flowRight,3000);
  assert.equal(result.top,940);
  assert.equal(result.bottom,3480);
  assert.equal(layout({xAlign:"right"}).flowRight,0);
  assert.equal(layout({x:"450"}).clipped,true);
});
