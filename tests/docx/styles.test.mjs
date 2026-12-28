import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";
const {effectiveColor,changeStyle,quickStyles,usedStyles,validateStyles}=await importTsModule("src/adapters/office/docxStyleGraph.ts");
const node=(id,type="paragraph",extra={})=>({id,name:id,type,base:"",link:"",num:"",priority:"",...extra});
const validate=(styles,lists=[])=>validateStyles({styles,lists,tables:[]});

test("DOCX-311 연결 스타일을 재지정할 때 양쪽의 이전 참조 정리",()=>{
  let rows=[node("p"),node("c","character"),node("other"),node("old","character")];
  rows=changeStyle(rows,"p",{link:"old"});
  rows=changeStyle(rows,"other",{link:"c"});
  rows=changeStyle(rows,"c",{link:"p"});
  assert.deepEqual(rows.map(s=>s.link),["c","p","",""]);
  assert.equal(validate(rows),"");
  assert.equal(validate(changeStyle(rows,"p",{link:""})),"");
});
test("DOCX-312~315,320 표와 목록 참조, 기본 문자·표 전환 및 사용 스타일",()=>{
  let styles=[node("p","paragraph",{num:"4",base:"base"}),node("base"),node("list","numbering"),
    node("c","character",{isDefault:true}),node("d","character"),node("t","table"),node("t2","table")];
  styles=changeStyle(styles,"d",{isDefault:true});
  styles=changeStyle(styles,"t",{isDefault:true});
  assert.equal(styles[3].isDefault,false);
  const ids=usedStyles({styles,tables:["","t2"],lists:[{id:"4",levels:[],link:"list"}]},
    {refs:["p"],implicit:["character"],numbers:[]});
  assert.deepEqual(ids,new Set(["p","base","list","d","t","t2"]));
});
test("DOCX-316 상속 및 목록 순환 거부, 정상 목록 역참조 허용",()=>{
  const pair=[node("a","paragraph",{base:"b"}),node("b","paragraph",{base:"a"})];
  assert.match(validate(pair),/순환/);
  const list=node("list","numbering",{num:"1"});
  assert.match(validate([list],[{id:"1",source:"list"}]),/순환/);
  assert.equal(validate([list],[{id:"1",link:"list"}]),"");
});
test("DOCX-317 중복 ID 및 이름과 다른 ID의 충돌 거부",()=>{
  assert.match(validate([node("x"),node("x")]),/중복/);
  assert.match(validate([node("P"),node("y","paragraph",{name:" p "})]),/충돌/);
  assert.match(validate([node("P","paragraph",{base:"Missing"})]),/기준/);
});
test("DOCX-318~319 숨김 제외와 빠른 스타일 순서 동률 보존",()=>{
  const rows=["4","1","0","1"].map((priority,i)=>node(String(i),"paragraph",{quick:true,priority,hidden:i===2}));
  assert.deepEqual(quickStyles(rows).map(s=>s.id),["1","3","0"]);
});

test("DOCX-311 글자색은 직접 지정, 문자 스타일, 문단 상속 순서로 확인",()=>{
  const styles=[node("base"),node("p","paragraph",{base:"base"}),node("c","character")];
  const colors=new Map([["base","ABCDEF"],["c","123456"]]);
  const run={paragraph:"p",character:"c",direct:"000000"};
  assert.equal(effectiveColor(styles,colors,run).value,"000000");
  run.direct="";
  assert.equal(effectiveColor(styles,colors,run).value,"123456");
  run.character="";
  assert.equal(effectiveColor(styles,colors,run).value,"ABCDEF");
});
