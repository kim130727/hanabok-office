import {test} from "node:test";
import assert from "node:assert/strict";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {mathWorkbook} from "../../verification/office-oracle/xlsx-integer-cases.mjs";
import {informationWorkbook,cases} from "../../verification/office-oracle/xlsx-information-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {informationFunctions,mathPlan,insertMath,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>informationFunctions.find(e=>e.name===name);
const context={name:"Math",sheetNames:["Math","다른, 시트","O'Brien"]};
const plan=(name,args,address="G1")=>mathPlan(entry(name),args,address,undefined,undefined,context);
const formula=(name,args)=>plan(name,args).formula;

test("XLSX-521~530 명령과 주소, 시트 이름, 텍스트·오류 구분",()=>{
  assert.equal(informationFunctions.length,10);
  informationFunctions.forEach((item,i)=>{
    assert.equal(item.id,"xlsx."+(521+i));
    const p=plan(item.name,item.example);
    assert.equal(p.range,"G1");
    assert.deepEqual(p.formulas,[[p.formula]]);
    assert.ok(p.formula.includes(item.name+"("));
  });
  assert.equal(formula("CELL",'"ADDRESS", $b$2:c4'),'CELL("address",$B$2:C4)');
  assert.equal(formula("CELL",'"row", \'다른, 시트\'!g1'),'CELL("row",\'다른, 시트\'!G1)');
  assert.equal(formula("INFO",'"RECALC"'),'INFO("recalc")');
  assert.equal(formula("ERROR.TYPE","#div/0!"),"ERROR.TYPE(#DIV/0!)");
  assert.equal(formula("ISFORMULA","'O''Brien'!g1"),"ISFORMULA('O''Brien'!G1)");
  assert.equal(formula("ISREF","a1:b2"),"ISREF(A1:B2)");
  assert.equal(formula("ISREF",'"A1"'),'ISREF("A1")');
  assert.equal(formula("ISNONTEXT",'"a,b""c"'),'ISNONTEXT("a,b""c")');
  assert.equal(formula("ISLOGICAL","false"),"ISLOGICAL(FALSE)");
  assert.equal(formula("ISNUMBER","#n/a"),"ISNUMBER(#N/A)");
  assert.equal(formula("ISEVEN","C3"),"IF(ISLOGICAL(C3),#VALUE!,ISEVEN(C3))");
});

test("XLSX-521~530 지원하지 않는 정보, 범위, 순환 참조와 임의 수식 거부",()=>{
  for (const item of informationFunctions) assert.throws(()=>plan(item.name,""));
  for (const [name,args] of [
    ["CELL",'"address"'],["CELL",'"type",A1,B2'],["CELL",'"width",A1'],["CELL",'"filename",A1'],
    ["CELL",'"row",F1:H3'],["CELL",'"contents",1'],["CELL",'"row",XFE1'],
    ["INFO",'"directory"'],["INFO",'"system"'],["INFO",'"recalc",B2'],["INFO","A1"],
    ["ISREF","Other!A1"],["ISREF","' [Book]Math'!A1"],["ISREF","A1:G1"],["ISREF","A1:A0"],
    ["ISFORMULA","3"],["ISFORMULA","#REF!"],["ISFORMULA","A1:B2"],["ISFORMULA","Math!$G$1"],
    ["ISEVEN","1,2"],["ISODD","1234567890123456"],["ISLOGICAL","A1:B2"],
    ["ISNUMBER","1/0"],["ISNONTEXT",'"x"&A1'],["ERROR.TYPE","#GETTING_DATA"],
    ["ERROR.TYPE","NA()"],["ERROR.TYPE","1+2"],["ISNUMBER","[book]Math!A1"]
  ]) assert.throws(()=>plan(name,args),name+" "+args);
});

test("XLSX-521~530 131개 정보 반환값과 오류 및 OOXML 수식 왕복",async()=>{
  const {bytes,before,after}=await informationWorkbook();
  assert.equal(cases.length,131);
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  assert.ok(xml.includes("_xlfn.ISFORMULA("));
  assert.ok(xml.includes('t="b"')&&xml.includes('t="e"'));
  for (const [i,c] of cases.entries()) for (const row of [before[i],after[i]]) {
    assert.equal(row.original,c.formula);
    assert.equal(row.formula,c.gallery);
    assert.equal(row.result,c.wasm??c.excel,c.formula);
  }
});

test("XLSX-523~530 원본을 숫자, 논리값, 오류, 빈 셀로 바꾸면 참조 검사 결과 재계산",async()=>{
  const book=await mathWorkbook();
  try {
    const {sheets,version}=book.readCells({ranges:[]});
    const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"G1:N1"}};
    const formulas=informationFunctions.slice(2).map(e=>formula(e.name,"A1"));
    assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas:[formulas]}]}).ok);
    const read=b=>b.readCells({ranges:[target]}).ranges[0].cells.flat().map(c=>c.value.value);
    assert.deepEqual(read(book),["#N/A",false,true,false,true,true,false,true]);
    book.editCell(0,0,0,"=1=1");
    assert.deepEqual(read(book),["#N/A",true,true,"#VALUE!","#VALUE!",true,true,false]);
    book.editCell(0,0,0,"=1/0");
    assert.deepEqual(read(book),[2,true,true,"#DIV/0!","#DIV/0!",true,false,false]);
    const reopened=openWorkbook(book.save());
    try {assert.deepEqual(read(reopened),read(book));}
    finally {reopened.dispose();}
    book.editCell(0,0,0,"");
    assert.deepEqual(read(book),["#N/A",false,true,true,false,true,false,false]);
  } finally {book.dispose();}
});

test("XLSX-521~530 기존 내용 교체 확인 및 선택 후 변경 보호",async()=>{
  const book=await mathWorkbook();
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    const selection={sheetId,cells:{anchor:{row:0,col:1}}};
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    const insert=(dest,replace)=>insertMath(api,dest,entry("CELL"),'"contents",A1',replace);
    const stale=await readDestination(api,selection);
    await assert.rejects(insert(stale,false),/확인/);
    book.editCell(0,0,1,"보호");
    await assert.rejects(insert(stale,true),/변경/);
    const current=await readDestination(api,selection);
    assert.equal(current.cell.value.value,"보호");
    await insert(current,true);
    book.editCell(0,0,0,"새 값");
    assert.equal((await readDestination(api,selection)).cell.value.value,"새 값");
  } finally {book.dispose();}
});
