import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";
const {encodeDefaults,emptyDefaults,activateStyle,moveGallery}=await importTsModule("src/adapters/office/docxStyleDefaults.ts");

test("DOCX-321~324 문서 기본값 단위, 0과 미변경 구분",()=>{
  assert.deepEqual(encodeDefaults({...emptyDefaults,size:"11.5",font:" Arial ",before:"0",after:"6.25",line:"1.25"}),
    {size:"23",font:"Arial",before:"0",after:"125",line:"300"});
  assert.equal(encodeDefaults(emptyDefaults).before,"");
  for (const change of [{size:"0"},{line:"0.01"},{size:"12.25"},{before:"-1"},{font:"\u0000"}])
    assert.throws(()=>encodeDefaults({...emptyDefaults,...change}));
});
test("DOCX-326,328 잠재 스타일 활성 시 ID 중복 방지 및 잠금 상속",()=>{
  const styles=[{type:"paragraph",id:"SampleA",name:"기본",isDefault:true}];
  const entry={name:"Sample A",priority:"12",locked:true};
  const active=activateStyle(styles,entry,"paragraph");
  assert.equal(active.id,"SampleA1");
  assert.equal(active.base,"SampleA");
  assert.equal(active.locked,true);
  assert.equal(active.quick,true);
  assert.throws(()=>activateStyle([...styles,active],entry,"paragraph"));
});
test("DOCX-327,330 갤러리 순서를 바꿔도 미표시 스타일 우선순위는 유지",()=>{
  const styles=["a","b","c"].map(id=>({id,priority:"42"}));
  const reordered=moveGallery(styles,styles.slice(0,2),1,-1);
  assert.deepEqual(reordered.map(s=>s.priority),["2","1","42"]);
  assert.equal(styles[0].priority,"42");
  assert.equal(moveGallery(styles,styles,0,-1),styles);
});
test("DOCX-325 누락된 문자·문단 스타일은 해당 종류의 기본값을 따르고 직접 지정 우선",async()=>{
  const {effectiveColor}=await importTsModule("src/adapters/office/docxStyleGraph.ts");
  const styles=[{type:"paragraph",id:"P",isDefault:true},{type:"character",id:"C",isDefault:true}];
  const colors=new Map([["P","111111"],["C","222222"]]);
  const run={paragraph:"UnknownP",character:"UnknownC",direct:""};
  assert.equal(effectiveColor(styles,colors,run).origin,"C");
  colors.delete("C");
  assert.equal(effectiveColor(styles,colors,run).origin,"P");
  assert.equal(effectiveColor(styles,colors,{...run,direct:"555555"}).value,"555555");
});
