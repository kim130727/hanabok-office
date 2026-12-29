import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";
import {mathWorkbook} from "../../verification/office-oracle/xlsx-integer-cases.mjs";
import {splitWorkbook,cases} from "../../verification/office-oracle/xlsx-split-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {splitFunctions,mathPlan,insertMath,readDestination,splitSource}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>splitFunctions.find(item=>item.name===name);
const plan=(name,args,address="G1",source)=>mathPlan(entry(name),args,address,undefined,source);

test("XLSX-461~470 선택 인수와 분리 범위 검증",()=>{
  assert.equal(new Set(splitFunctions.map(item=>item.id)).size,10);
  for (const e of splitFunctions) assert.ok(plan(e.name,e.example).formula);
  assert.equal(plan("JIS","C2").formula,"DBCS(C2)");
  assert.equal(splitSource(' $c$2 ,","'),"C2");
  assert.equal(splitSource('Sheet!A2,","'),null);
  assert.equal(plan("TEXTSPLIT",'"a.b;c",".",";"',"Z2").range,"Z2:AA3");
  assert.equal(plan("TEXTSPLIT",'"a,,b",",",,TRUE').range,"G1:H1");
  assert.equal(plan("TEXTSPLIT",'"a,b",","').formulas[0][1],'IFERROR(INDEX(TEXTSPLIT("a,b",","),1,2),"b")');
  for (const args of ['"abc",,','"x",""','"x",A1','"x",";",,2','"a",",",,,2','"a",",",,TRUE,0,"x",1','"a",",",,TRUE,0,SUM(A1)','"a",",",,TRUE,0,"x"&B1'])
    assert.throws(()=>plan("TEXTSPLIT",args));
  assert.throws(()=>plan("TEXTSPLIT",'"'+('a,'.repeat(32))+'b",","'),/32/);
  assert.throws(()=>plan("TEXTSPLIT",'"a,b",","',"XFD1"),/시트/);
  assert.throws(()=>plan("TEXTSPLIT",'H1,","',"G1","a,b"),/순환/);
  assert.throws(()=>plan("TEXTSPLIT",'"a,b",",",,,,H1'),/순환/);
  assert.throws(()=>plan("TEXTBEFORE",'"a",",",,2'));
  assert.throws(()=>plan("TEXTAFTER",'"a",,1'));
  assert.throws(()=>plan("ARRAYTOTEXT","A1:G2"),/순환/);
  assert.throws(()=>plan("VALUETOTEXT","A1:A2"),/범위/);
});

test("XLSX-461~470 한국어 Excel 지원 여부, 호환 수식과 WASM 저장·재열기",async()=>{
  const {bytes,before,after}=await splitWorkbook();
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  assert.ok(pkg.readPartText("xl/worksheets/sheet1.xml").includes("_xlfn.TEXTSPLIT("));
  assert.ok(cases.length>=130);
  for (const [i,c] of cases.entries()) for (const row of [before[i],after[i]]) {
    assert.equal(row.original,c.formula);
    assert.equal(row.formula,c.gallery);
    assert.equal(row.result,c.excel,c.formula);
  }
});

test("XLSX-463 참조 변경 후 재계산과 인접 셀 보호",async()=>{
  const book=await mathWorkbook();
  try {
    const {sheets}=book.readCells({ranges:[]});
    const sheetId=sheets[0].sheetId;
    const selection={sheetId,cells:{anchor:{row:0,col:6}}};
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    book.editCell(0,1,2,"가,나;다,라");
    book.editCell(0,1,7,"보호");
    const insert=async()=>insertMath(api,await readDestination(api,selection),entry("TEXTSPLIT"),'C2,",",";"',false);
    await assert.rejects(insert,/기존 내용/);
    const values=()=>book.readCells({ranges:[{sheetId,range:{kind:"a1",a1:"G1:H2"}}]}).ranges[0].cells.flat().map(c=>c.value.value);
    assert.equal(values()[3],"보호");
    book.editCell(0,1,7,"");
    await insert();
    assert.deepEqual(values(),["가","나","다","라"]);
    book.editCell(0,1,2,"a,b;c,d");
    assert.deepEqual(values(),["a","b","c","d"]);
  } finally {book.dispose();}
});
