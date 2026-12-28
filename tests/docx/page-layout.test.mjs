import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";
const {pageLayout,emptyPage,twips,characterDelta,hasPageEdits}=await importTsModule("src/adapters/office/docxPageLayout.ts");
const page={top:1000,bottom:1000,left:800,right:800,width:12000,height:16000,gutter:200,rightBind:false,align:"top",grid:"",line:0,pitch:11};
const layout=patch=>pageLayout(page,{...emptyPage,...patch},"normal",11);

test("DOCX-361~363 책 접기·우측·상단 제본 좌표와 유효 폭",()=>{
  assert.equal(layout({mode:"book",gutter:"24"}).left,1280);
  assert.equal(layout({side:"right"}).left,800);
  assert.equal(layout({side:"right"}).width,10200);
  assert.equal(layout({mode:"top"}).width,10400);
  assert.equal(layout({mode:"top"}).height,13800);
  assert.equal(layout({mode:"top"}).top,1200);
  assert.throws(()=>layout({gutter:"550"}));
});
test("DOCX-364 첫 장 여백의 0과 유지 구분, 원본 보존",()=>{
  const margins={...emptyPage.margins,top:"0",left:"36.05"};
  assert.equal(layout({margins}).next.left,721);
  assert.equal(layout({margins}).top,0);
  assert.equal(page.top,1000);
  assert.equal(hasPageEdits(emptyPage),false);
  assert.equal(hasPageEdits({...emptyPage,margins}),true);
  assert.throws(()=>twips("-1",true));
});
test("DOCX-365~366 기준 글자 크기와 피치 차이 및 줄 단위",()=>{
  assert.equal(characterDelta("21",11),40960);
  assert.equal(characterDelta("10.5",11),-2048);
  assert.equal(layout({pitch:"11"}).next.grid,"linesAndChars");
  assert.equal(layout({line:"17.5"}).next.line,350);
  assert.equal(layout({line:"17.5"}).next.grid,"lines");
  for (const line of ["0","NaN","1.001","800"]) assert.throws(()=>layout({line}));
});
test("DOCX-367~370 세로 맞춤과 잘못된 값 거부",()=>{
  for(const align of ["top","center","bottom","both"]) assert.equal(layout({align}).next.align,align);
  assert.throws(()=>layout({align:"invalid"}));
});
