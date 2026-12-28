import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";

const {scripts,fontAliases,fontChange,fontName,complexSize}=await importTsModule("src/adapters/office/docxScriptFonts.ts");
const aliases=new Map(Object.entries(fontAliases));
test("DOCX-291~296 네 글꼴 슬롯의 직접 지정과 테마 우선순위",()=>{
  const attributes=["asciiTheme","hAnsiTheme","eastAsiaTheme","cstheme"];
  const suffix=["Ascii","HAnsi","EastAsia","Bidi"];
  scripts.forEach((s,i)=>{
    assert.equal(fontChange(s,{mode:"keep"},aliases),null);
    assert.deepEqual(fontChange(s,{mode:"direct",name:" Arial "},aliases),{set:s.key,remove:attributes[i],value:"Arial"});
    for(const mode of ["major","minor"]) assert.deepEqual(fontChange(s,{mode},aliases),
      {set:attributes[i],remove:s.key,value:mode+suffix[i]});
  });
});
test("DOCX-297 복합 문자 크기 반 포인트 변환과 경계",()=>{
  assert.equal(complexSize("13.5"),"27");
  for(const value of ["","0","400.5","12.2","NaN"]) assert.throws(()=>complexSize(value));
});
test("DOCX-300 글꼴 이름 별칭과 원문 보존",()=>{
  assert.equal(fontName("김정철명조",aliases),"KimjungchulMyungjo");
  assert.equal(fontName("새 글꼴",aliases),"새 글꼴");
  assert.throws(()=>fontName(" ",aliases));
  assert.throws(()=>fontName("이름\u0000",aliases));
});
