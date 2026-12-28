import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";
const {paperName,sectionLayout,sectionOrder}=await importTsModule("src/adapters/office/docxSections.ts");
const values={width:"595.3",height:"841.9",left:"72",right:"72",top:"72",bottom:"72",gutter:"0",columns:"1",gap:"36",format:"decimal",start:"",chapter:"",separator:"hyphen"};
const layout=(patch,options={})=>sectionLayout({values,...options},{...values,...patch});
test("DOCX-381~383,388 용지 방향과 위·옆 제본 본문 면적",()=>{
  assert.equal(paperName(values),"A4");
  assert.equal(paperName({...values,width:"841.9",height:"595.3"}),"A4");
  assert.equal(layout({gutter:"10"}).bodyWidth,11906-3080);
  assert.equal(layout({gutter:"10"},{topBind:true}).bodyHeight,16838-3080);
  for (const p of [{width:""},{height:"140"},{left:"-2"},{gutter:"500"},{top:"0.02"}]) assert.throws(()=>layout(p));
});
test("DOCX-384,389 단 너비와 개별 열 설정 보존",()=>{
  assert.equal(layout({columns:"3",gap:"12.05"}).gap,241);
  for (const p of [{columns:"0"},{columns:"2.1"},{columns:"3",gap:"240"}]) assert.throws(()=>layout(p));
  assert.throws(()=>layout({columns:"2"},{unequal:true}));
});
test("DOCX-385~387 쪽번호 형식과 장 번호 경계",()=>{
  layout({format:"upperRoman",start:"1",chapter:"9",separator:"period"});
  for (const p of [{format:"other"},{start:"-1"},{start:"32768"},{chapter:"10"},{chapter:"2",separator:"bad"}])
    assert.throws(()=>layout(p));
});
test("DOCX-390 이동 대상 외 순서 유지",()=>{
  assert.deepEqual(sectionOrder(4,1,3),[0,2,3,1]);
  assert.deepEqual(sectionOrder(3,2,0),[2,0,1]);
  assert.throws(()=>sectionOrder(3,1,3));
  assert.throws(()=>sectionOrder(1,-1,0));
});
