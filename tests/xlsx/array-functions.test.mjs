import {test} from "node:test";
import assert from "node:assert/strict";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {mathWorkbook} from "../../verification/office-oracle/xlsx-integer-cases.mjs";
import {arrayWorkbook,cases} from "../../verification/office-oracle/xlsx-array-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {arrayFunctions,mathPlan,insertMath,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>arrayFunctions.find(item=>item.name===name);
const plan=(name,args,address="G1",kinds)=>mathPlan(entry(name),args,address,undefined,undefined,undefined,kinds);

test("XLSX-501~510 크기, 음수·중복 선택, 생략과 주소 경계",()=>{
  assert.equal(arrayFunctions.length,10);
  arrayFunctions.forEach((e,i)=>{
    assert.equal(e.id,"xlsx."+(501+i));
    assert.ok(plan(e.name,e.example).formula.startsWith(e.name+"("));
  });
  assert.equal(plan("TAKE","$a$1:$c$4,-2,-2","Z1").range,"Z1:AA2");
  assert.equal(plan("TAKE","A1:B4,1,1").range,"G1");
  assert.equal(plan("DROP","A1:C4,,-1").range,"G1:H4");
  assert.equal(plan("CHOOSECOLS","A1:B2,-1,1,-1").range,"G1:I2");
  assert.equal(plan("CHOOSEROWS","A1:B2,1,1,-1").range,"G1:H3");
  assert.equal(plan("TOROW","A1:B2,,true").range,"G1:J1");
  assert.equal(plan("TOCOL","A1:B2,3","G1",[["text","error"],["empty","number"]]).range,"G1:G2");
  assert.equal(plan("WRAPCOLS","A1:C1,4").range,"G1:G3");
  assert.equal(plan("WRAPROWS","A1:A3,2").range,"G1:H2");
  assert.equal(plan("EXPAND",'A1,2,2,"a,b""c"').formulas[1][1].endsWith(',"a,b""c")'),true);
  assert.equal(plan("VSTACK","A1:B2,C1:C2,A3:C3").range,"G1:I5");
});

test("XLSX-501~510 빈 배열, 잘못된 번호·크기, 외부 수식, 입력 겹침 거부",()=>{
  for (const [name,args] of [
    ["TAKE","A1:A3,0"],["TAKE","A1:C2,,0"],["TAKE","A1:B3,1.5"],["TAKE","A1,A2"],
    ["DROP","A1:B3,0"],["DROP","A1:B3,-3"],["DROP","A1:B3,,2"],
    ["CHOOSECOLS","A1:B3,3"],["CHOOSEROWS","A1:B3,0"],["CHOOSEROWS","A1:B3,-4"],
    ["TOROW","A1:B2,4"],["TOCOL","A1:B2,0,2"],["TOROW","A1:A257"],["TOCOL","A1:A1025,1"],
    ["WRAPROWS","A1:B3,2"],["WRAPCOLS","A1:B1,0"],["WRAPROWS","A1:A3,2,H2"],
    ["EXPAND","A1:B3,2,2"],["EXPAND","A1,33,33"],["EXPAND","A1,2,2,SUM(B1)"],
    ["EXPAND",'A1,2,2,"x"&B2'],["EXPAND","A1,2,2,A1:B2"],
    ["VSTACK","A1:B2,H3"],["VSTACK","A1,Other!B2"],["VSTACK","A1,B2,"],
    ["VSTACK",Array(33).fill("A1").join(",")]
  ]) assert.throws(()=>plan(name,args),name+" "+args);
  assert.throws(()=>plan("TAKE","A1:B2,1","XFD1"),/시트/);
  assert.throws(()=>plan("VSTACK","A1,A2","XFD1048576"),/시트/);
  assert.throws(()=>plan("TOCOL","A1:B1,3","G1",[["error","empty"]]),/#CALC!/);
});

test("XLSX-501~510 배열 54개 253셀의 값·오류와 수식 저장 및 재열기",async()=>{
  const {bytes,before,after}=await arrayWorkbook();
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const e of arrayFunctions) assert.ok(xml.includes("_xlfn."+e.name+"("),e.name);
  assert.equal(cases.length,253);
  assert.equal(new Set(cases.map(c=>c.formula.replace(/,\d+,\d+\)$/,""))).size,54);
  for (const [i,c] of cases.entries()) for (const row of [before[i],after[i]]) {
    assert.equal(row.original,c.formula);
    assert.equal(row.formula,c.gallery);
    assert.equal(row.result,c.excel,c.formula);
  }
});

test("XLSX-505~506 제외 옵션의 재계산과 버전·기존 셀 보호",async()=>{
  const book=await mathWorkbook();
  try {
    const {sheets}=book.readCells({ranges:[]}),sheetId=sheets[0].sheetId;
    const selection={sheetId,cells:{anchor:{row:0,col:6}}};
    let edits=0;
    const api={readCells:p=>book.readCells(p),applyEdits:p=>{edits++;return book.applyEdits(p);}};
    const insert=dest=>insertMath(api,dest,entry("TOCOL"),"$C$2:$E$3,3,TRUE",false);
    const read=b=>b.readCells({ranges:[{sheetId,range:{kind:"a1",a1:"G1:G4"}}]}).ranges[0].cells.flat().map(c=>c.value.value);
    const stale=await readDestination(api,selection);
    book.editCell(0,2,6,"보호");
    await assert.rejects(insert(stale),/변경/);
    await assert.rejects(insert(await readDestination(api,selection)),/기존 내용/);
    assert.equal(edits,0);
    book.editCell(0,2,6,"");
    book.editCell(0,3,6,"범위 밖");
    await insert(await readDestination(api,selection));
    assert.equal(edits,1);
    assert.deepEqual(read(book),["x",true,2,"범위 밖"]);
    book.editCell(0,1,2,"");
    assert.deepEqual(read(book),[true,2,"#N/A","범위 밖"]);
    book.editCell(0,1,4,"7");
    book.editCell(0,2,4,"8");
    assert.deepEqual(read(book),[true,2,7,"범위 밖"]);
    const reopened=openWorkbook(book.save());
    try {assert.deepEqual(read(reopened),[true,2,7,"범위 밖"]);}
    finally {reopened.dispose();}
  } finally {book.dispose();}
});

test("XLSX-507~510 원본과 채울 값 참조 변경 후 재계산",async()=>{
  const book=await mathWorkbook();
  try {
    const {sheets,version}=book.readCells({ranges:[]});
    const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"G1:H2"}};
    const {formulas}=plan("WRAPROWS","A1:A3,2,C2");
    assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas}]}).ok);
    const read=()=>book.readCells({ranges:[target]}).ranges[0].cells.flat().map(c=>c.value.value);
    assert.deepEqual(read(),[3,4,5,"x"]);
    book.editCell(0,1,2,"새 값");
    book.editCell(0,2,0,"9");
    assert.deepEqual(read(),[3,4,9,"새 값"]);
  } finally {book.dispose();}
});
