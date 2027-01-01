import test from "node:test";
import assert from "node:assert/strict";
import {strToU8,strFromU8,unzipSync,zipSync} from "fflate";
import {openWorkbook} from "@betteroffice/xlsx";
import {nameBook} from "../../verification/office-oracle/write-xlsx-defined-names.mjs";
import {changes} from "../../verification/office-oracle/xlsx-defined-name-cases.mjs";
import {assertNamePreserved,definitionError,editName,identifierError,nameIndex,resolveName,selectionRef} from "../../src/adapters/office/xlsxDefinedNames.js";
import {checkOfficeSave} from "../../src/adapters/office/officeSaveGuard.js";

const {source,first,second,stages}=await nameBook();
const names=nameIndex(source);
const create=(name,refersTo,scope=null)=>({action:"create",name,refersTo,scope});
function patch(bytes,fn) {
  const entries=unzipSync(bytes),path="xl/workbook.xml";
  entries[path]=strToU8(fn(strFromU8(entries[path])));
  return zipSync(entries);
}
function grid(data,index) {
  const book=openWorkbook(data);
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[index].sheetId;
    return book.readCells({ranges:[{sheetId,range:{kind:"a1",a1:"A1:F1"}}]}).ranges[0].cells[0];
  } finally {book.dispose();}
}

test("XLSX-861~862 같은 이름의 시트별 우선순위와 전역 대체",async()=>{
  const {items}=nameIndex(first);
  for (const [i,name] of ["Sales","East","Summary"].entries()) {
    assert.equal(resolveName(items,"unitprice",i).refersTo,name+"!$A$1");
    assert.equal(grid(first,i)[1].value.value,20*(i+1));
  }
  const deleted=await editName(first,{action:"delete",scope:1,name:"UnitPrice"});
  assert.equal(grid(deleted,1)[1].value.value,60);
  assert.equal(grid(deleted,0)[1].value.value,20);
  assert.equal(definitionError(names,changes[0]),"");
  assert.match(definitionError(nameIndex(first),changes[0]),/이미/);
});

test("XLSX-863 이름 문자, 주소와 중복 검사",()=>{
  for (const name of ["단가","_기간1","\\Budget","A.B","가".repeat(255),"XFE1"]) assert.equal(identifierError(name),"");
  for (const name of ["","1a","a b","C","R","RC","R12C","R1C1","A1","XFD1048576","a/b","가".repeat(256),"_xlnm.Test"])
    assert.ok(identifierError(name),name);
  assert.match(definitionError(names,create("UNITPRICE","1")),/이미/);
  assert.equal(selectionRef("O'Brien","A1:XFD2"),"'O''Brien'!$A$1:$XFD$2");
});

test("XLSX-864 이름 삭제 후 수식 원문 유지와 #NAME? 오류",()=>{
  assert.equal(grid(stages[2],0)[3].value.value,8);
  for (const data of [first,second]) {
    assert.ok(!nameIndex(data).items.some(n=>n.name==="OldFee"));
    const xml=strFromU8(unzipSync(data)["xl/worksheets/sheet1.xml"]);
    assert.match(xml,/<c r="D1"[^>]*t="e"[^>]*><f>OldFee\+1<\/f><v>#NAME\?<\/v>/);
  }
});

test("XLSX-865~866 범위와 수식 정의 변경 후 WASM 재계산과 재저장",()=>{
  assert.equal(grid(stages[0],0)[2].value.value,13);
  assert.equal(grid(stages[1],0)[2].value.value,15);
  for (const [data,a] of [[first,10],[second,12]]) {
    assert.equal(checkOfficeSave(source,data,"xlsx"),null);
    for (const i of [0,1,2]) {
      const cells=grid(data,i);
      assert.equal(cells[1].value.value,[a*2,40,60][i]);
      assert.equal(cells[2].value.value,a+5);
      assert.equal(cells[4].value.value,a+21);
      assert.equal(cells[5].value.value,14);
    }
  }
});

test("XLSX-867~868 숨김 이름 읽기와 XML 설명 보존",async()=>{
  for(const data of [first,second]) {
    const {items}=nameIndex(data);
    const hidden=items.find(n=>n.name==="HiddenFee");
    assert.ok(hidden.hidden && hidden.readonly);
    assert.equal(hidden.comment,"Do not change");
    assert.equal(resolveName(items,"Units",null).comment,"Volume & count");
    assert.equal(resolveName(items,"UnitPrice",0).comment,"Sales price");
  }
  await assert.rejects(editName(first,{action:"delete",name:"HiddenFee",scope:null}),/변경/);
  assert.throws(()=>assertNamePreserved(names,patch(source,s=>s.replace("Sales price","Changed"))),/보존/);
});

function externalSample() {
  const parts=unzipSync(source);
  const ns="http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const main="http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  const rel="http://schemas.openxmlformats.org/package/2006/relationships";
  const link="xl/externalLinks/externalLink1.xml";
  const add=(path,after,before)=>{parts[path]=strToU8(strFromU8(parts[path]).replace(after,before+after));};
  add("xl/workbook.xml","<definedNames>",'<externalReferences><externalReference r:id="rId99"/></externalReferences>');
  add("xl/workbook.xml","</definedNames>",'<definedName name="ForeignValue">[1]Rates!$A$1</definedName>');
  add("xl/_rels/workbook.xml.rels","</Relationships>",'<Relationship Id="rId99" Type="'+ns+'/externalLink" Target="externalLinks/externalLink1.xml"/>');
  add("[Content_Types].xml","</Types>",'<Override PartName="/'+link+'" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.externalLink+xml"/>');
  parts[link]=strToU8('<externalLink xmlns="'+main+'" xmlns:r="'+ns+'"><externalBook r:id="rId1"><sheetNames><sheetName val="Rates"/></sheetNames></externalBook></externalLink>');
  parts["xl/externalLinks/_rels/externalLink1.xml.rels"]=strToU8('<Relationships xmlns="'+rel+'"><Relationship Id="rId1" Type="'+ns+'/externalLinkPath" Target="rates.xlsx" TargetMode="External"/></Relationships>');
  return zipSync(parts);
}

test("XLSX-869 외부 참조와 관계를 열지 않고 보존하고 변경 시 거부",async()=>{
  const bytes=externalSample(),before=nameIndex(bytes);
  const external=resolveName(before.items,"ForeignValue",null);
  assert.ok(external.external && external.readonly);
  const after=await editName(bytes,changes[1]);
  const edited=nameIndex(after);
  assert.equal(edited.links,before.links);
  assert.deepEqual(resolveName(edited.items,"ForeignValue",null),external);
  assert.equal(resolveName(edited.items,"Units",null).refersTo,changes[1].refersTo);
  const book=openWorkbook(after);
  try {
    book.editCell(0,0,0,"12");
    const saved=book.save();
    assert.equal(assertNamePreserved(edited,saved),saved);
  } finally {book.dispose();}
  assert.throws(()=>assertNamePreserved(edited,patch(after,s=>s.replace("[1]Rates","[2]Rates"))),/보존/);
  const damaged=unzipSync(after);
  delete damaged["xl/externalLinks/_rels/externalLink1.xml.rels"];
  assert.throws(()=>assertNamePreserved(edited,zipSync(damaged)),/외부/);
  await assert.rejects(editName(bytes,{action:"delete",name:"ForeignValue",scope:null}),/변경/);
});

test("XLSX-870 잘못된 참조와 보호 문서 경고, 수식 오류에서 원본 유지",async()=>{
  const bad=patch(source,s=>s.replace("Sales!$A$1:$A$2","#REF!"));
  assert.match(resolveName(nameIndex(bad).items,"Units",0).warning,/참조 오류/);
  for(const expr of ["","Missing!$A$1","NoName","SUM(","#REF!","[1]Rates!A1",'WEBSERVICE("test")'])
    await assert.rejects(editName(source,create("TestName",expr)));
  const locked=patch(source,s=>s.replace("<bookViews>",'<workbookProtection lockStructure="1"/><bookViews>'));
  await assert.rejects(editName(locked,changes[0]),/보호/);
  assert.equal(nameIndex(source).items.length,5);
});

test("XLSX-868~870 참조 변경 또는 필수 외부 관계 유실 시 저장 차단",()=>{
  assert.throws(()=>assertNamePreserved(names,patch(source,s=>s.replace("Sales!$A$1:$A$2","Sales!$B$1:$B$2"))),/보존/);
  const sample=externalSample(),parts=unzipSync(sample);
  const path="xl/_rels/workbook.xml.rels";
  parts[path]=strToU8(strFromU8(parts[path]).replace("externalLink1.xml","externalLink3.xml"));
  assert.throws(()=>assertNamePreserved(nameIndex(sample),zipSync(parts)),/외부/);
});
