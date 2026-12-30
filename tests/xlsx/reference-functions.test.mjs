import {test} from "node:test";
import assert from "node:assert/strict";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {referenceBook,referenceWorkbook,cases} from "../../verification/office-oracle/xlsx-reference-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {referenceFunctions,mathPlan,insertMath,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>referenceFunctions.find(item=>item.name===name);
const context={name:"Math",sheetNames:["Math","두번째","다음 시트","O'Brien","서울, 부산"]};
const formula=(name,args)=>mathPlan(entry(name),args,"G1",undefined,undefined,context).formula;

test("XLSX-491~500 선택 인수와 절대 주소, 작은따옴표 및 영역 구분",()=>{
  assert.equal(referenceFunctions.length,10);
  referenceFunctions.forEach((e,i)=>{
    assert.equal(e.id,"xlsx."+(491+i));
    assert.ok(formula(e.name,e.example).startsWith(e.name+"("));
  });
  for (const name of ["ROW","COLUMN","SHEET","SHEETS"]) assert.equal(formula(name," "),name+"()");
  assert.equal(formula("AREAS","a1:$b$3, D2"),"AREAS((A1:$B$3,D2))");
  assert.equal(formula("AREAS","('서울, 부산'!A1, '서울, 부산'!B3)"),"AREAS(('서울, 부산'!A1,'서울, 부산'!B3))");
  assert.equal(formula("FORMULATEXT","'O''Brien'!$a$1"),"FORMULATEXT('O''Brien'!$A$1)");
  assert.equal(formula("SHEET",'"다음 시트"'),'SHEET("다음 시트")');
  assert.equal(formula("ADDRESS",'2,3,4,FALSE,"My Sheet"'),'ADDRESS(2,3,4,FALSE,"My Sheet")');
  assert.equal(formula("ROWS","'다음 시트'!G1:G3"),"ROWS('다음 시트'!G1:G3)");
  for (const [name,args] of [
    ["ADDRESS","1"],["ADDRESS","1,2,3,4,5,6"],["AREAS","A1,,B2"],["AREAS","SUM(A1,B2)"],
    ["AREAS",Array(33).fill("A1").join(",")],["AREAS","(A1,B1:G1)"],["COLUMN","XFE1"],
    ["ROW","A1048577"],["COLUMN","A1,B1"],["COLUMNS",""],["ROWS","2"],["COLUMNS",'"A1"'],
    ["ROWS","A1:B2:C3"],["SHEET","'없음'!A1"],["SHEETS",'"Math"'],["SHEETS","A:B:C!A1"],
    ["FORMULATEXT","'math'!$G$1"],["FORMULATEXT","[other.xlsx]Sheet!A1"],
    ["SHEET","'C:\\folder\\[Book.xlsx]sheet'!A1"],["ROWS","'Math'!A1)+SUM(A1"],["ROW","'O'Brien'!A1"]
  ]) assert.throws(()=>formula(name,args),name+" "+args);
});

test("XLSX-500 HTTPS 및 내부 링크만 허용하고 표시 값과 주소를 분리",()=>{
  for (const target of ["https://example.org/a?x=1&y=2","#A1","#Math!$A$1","#'다음 시트'!B3"]){
    const args='"'+target+'","열기, 이동"';
    assert.equal(formula("HYPERLINK",args),"HYPERLINK("+args+")");
  }
  for (const target of ["http://example.org","javascript:void(0)","file:///x","data:text/plain,x","//example.org","https://",
    "https://name@example.org","https://a b","https://a\\b","#'없음'!A1","#A0","#XFE1","#[other.xlsx]Sheet!A1","#A1&1"])
    assert.throws(()=>formula("HYPERLINK",'"'+target+'"'),target);
  assert.throws(()=>formula("HYPERLINK",'A1,"열기"'));
  assert.throws(()=>formula("HYPERLINK",'"#A1",G1'));
});

test("XLSX-491~500 한국어 Excel 실측 187건과 OOXML 수식, 결과 재열기",async()=>{
  const {bytes,before,after}=await referenceWorkbook();
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const name of ["SHEET","SHEETS","FORMULATEXT"]) assert.ok(xml.includes("_xlfn."+name+"("));
  assert.ok(xml.includes("HYPERLINK("));
  assert.equal(cases.length,187);
  for (const [i,c] of cases.entries()) for (const row of [before[i],after[i]]) {
    assert.equal(row.original,c.formula);
    assert.equal(row.formula,c.gallery);
    assert.equal(row.result,c.excel,c.formula);
  }
});

test("XLSX-497~500 숨김 시트와 시트 구간, 원식 및 링크 표시 값 재계산",async()=>{
  const book=await referenceBook();
  try {
    const {sheets}=book.readCells({ranges:[]});
    assert.equal(sheets[1].visibility,"hidden");
    const sheetId=sheets[0].sheetId;
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    const insert=async(col,name,args)=>{
      const dest=await readDestination(api,{sheetId,cells:{anchor:{row:0,col}}});
      await insertMath(api,dest,entry(name),args,false);
    };
    await insert(6,"SHEET",'"다음 시트"');
    await insert(7,"SHEETS","'Math:다음 시트'!A1");
    await insert(8,"FORMULATEXT","B1");
    await insert(9,"HYPERLINK",'"#A1",B1');
    await insert(10,"SHEETS","'다음 시트:두번째'!A1");
    const read=b=>b.readCells({ranges:[{sheetId,range:{kind:"a1",a1:"G1:K1"}}]}).ranges[0].cells[0].map(c=>c.value.value);
    assert.deepEqual(read(book),[3,3,"#N/A",1,2]);
    book.editCell(0,0,1,"=A1+5");
    assert.deepEqual(read(book),[3,3,"=A1+5",8,2]);
    book.editCell(0,0,1,"=SUM(A1:A3)");
    const saved=openWorkbook(book.save());
    try {assert.deepEqual(read(saved),[3,3,"=SUM(A1:A3)",12,2]);}
    finally {saved.dispose();}
  } finally {book.dispose();}
});
