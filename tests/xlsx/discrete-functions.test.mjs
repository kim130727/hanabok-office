import {test} from "node:test";
import assert from "node:assert/strict";
import {mathWorkbook} from "../../verification/office-oracle/xlsx-integer-cases.mjs";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {discreteWorkbook,cases} from "../../verification/office-oracle/xlsx-discrete-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {discreteFunctions,mathPlan,insertMath,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>discreteFunctions.find(e=>e.name===name);
const plan=(name,args,address="G1")=>mathPlan(entry(name),args,address);
const formula=(name,args)=>plan(name,args).formula;

test("XLSX-571~580 함수 ID, 확률 인수, 선택 상한과 범위",()=>{
  assert.equal(discreteFunctions.length,10);
  discreteFunctions.forEach((e,i)=>{
    assert.equal(e.id,"xlsx."+(571+i));
    const p=plan(e.name,e.example);
    assert.ok(p.formula.includes(e.name+"("));
    assert.deepEqual(p.formulas,[[p.formula]]);
    assert.equal(p.range,"G1");
  });
  assert.equal(formula("BINOM.DIST.RANGE","5, 50%, 1"),"BINOM.DIST.RANGE(5,50%,1)");
  assert.ok(formula("BINOM.INV","10,25%,95%").includes("BINOM.INV(10,25%,95%)"));
  assert.equal(formula("POISSON.DIST","1,2,true"),"POISSON.DIST(1,2,TRUE)");
  assert.ok(formula("PROB","$a$1:a3,b1:b3,2").includes("PROB($A$1:A3,B1:B3,2)"));
});

test("XLSX-571~580 필수 인수, 비율, PROB의 범위와 순환 참조 확인",()=>{
  for (const item of discreteFunctions) {
    const args=item.example.split(", ");
    assert.throws(()=>plan(item.name,args.slice(0,item.required-1).join(",")));
    assert.throws(()=>plan(item.name,item.example+",1"));
    for (const bad of ["Other!A1","$G$1","XFE1","1e999","SUM(A1)","1234567890123456"])
      assert.throws(()=>plan(item.name,[bad,...args.slice(1)].join(",")));
  }
  for (const [name,args] of [
    ["BINOM.INV","5%,1,1"],["BINOM.DIST","2,4,50%%,TRUE"],["BINOM.DIST.RANGE","5,,2"],
    ["HYPGEOM.DIST","1,2,3,4%,TRUE"],["NEGBINOM.DIST","1,2,A1%,FALSE"],
    ["F.DIST.RT","1,A1:A3,3"],["F.INV","A1%,1,2"],["POISSON.DIST","2,50%,TRUE"],
    ["PROB","1,B1:B3,1"],["PROB","A1:A3,TRUE,2"],["PROB",'A1:A3,"3",1'],
    ["PROB","A1:A3,F1:H2,1"],["PROB","A3:A1,B1:B3,1"],["PROB","A1:A4097,B1:B4097,1"],
    ["PROB","A1:A3,B1:B3,1,G1"],["PROB","A1:A3,B1:B3,A1:A2"]
  ]) assert.throws(()=>plan(name,args),name+" "+args);
});

test("XLSX-571~580 한국어 Excel 1517건의 분포값·오류와 수식 왕복",async()=>{
  const {bytes,before,after}=await discreteWorkbook();
  assert.equal(cases.length,1517);
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const item of discreteFunctions) assert.ok(xml.includes((item.name==="PROB"?"":"_xlfn.")+item.name+"("),item.name);
  assert.equal(cases.filter(c=>c.wasm!==undefined).length,16);
  for (const [i,c] of cases.entries()) for (const row of [before[i],after[i]]) {
    assert.equal(row.original,c.formula);
    assert.equal(row.formula,c.gallery);
    if (c.wasm!==undefined) {
      assert.ok(c.formula.startsWith("BINOM.INV("));
      assert.equal(c.excel,c.wasm+1);
      assert.equal(row.result,c.wasm,c.formula);
    } else if (typeof c.excel==="number") {
      assert.equal(typeof row.result,"number",c.formula);
      assert.ok(Math.abs(row.result-c.excel)<=1e-12*Math.abs(c.excel),c.formula);
    } else assert.equal(row.result,c.excel,c.formula);
  }
});

test("XLSX-575·577 표본의 경계, 실제 확률 0과 빈 범위, 참조 오류 복구",async()=>{
  const book=await mathWorkbook();
  try {
    const {sheets,version}=book.readCells({ranges:[]});
    const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"G1:G3"}};
    const formulas=[[formula("PROB","B1:B3,E1:E3,1,2")],
      [formula("HYPGEOM.DIST","B1,4,4,5,TRUE")],[formula("HYPGEOM.DIST","B1,4,4,5,FALSE")]];
    assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas}]}).ok);
    const values=()=>book.readCells({ranges:[target]}).ranges[0].cells.map(([c])=>c.value.value);
    assert.deepEqual(values(),["#DIV/0!",0,0]);
    for (const [i,v] of ["0.25","0","0.75"].entries()) book.editCell(0,i,4,v);
    assert.equal(values()[0],0.25);
    book.editCell(0,0,4,"0.5");
    assert.equal(values()[0],"#NUM!");
    book.editCell(0,0,4,"=1/0");
    assert.equal(values()[0],"#DIV/0!");
    book.editCell(0,0,4,"0.25");
    book.editCell(0,0,1,"5");
    assert.deepEqual(values(),[0,1,0]);
  } finally {book.dispose();}
});

test("XLSX-580 F분포 역함수의 확률 수정, 재열기와 기존 셀 보호",async()=>{
  const book=await mathWorkbook();
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    const selection={sheetId,cells:{anchor:{row:0,col:1}}};
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    const insert=(dest,replace)=>insertMath(api,dest,entry("F.INV"),"E1,2,3",replace);
    const dest=()=>readDestination(api,selection);
    const stale=await dest();
    await assert.rejects(insert(stale,false),/확인/);
    book.editCell(0,0,4,"0.3");
    await assert.rejects(insert(stale,true),/변경/);
    assert.equal((await dest()).cell.value.value,1);
    await insert(await dest(),true);
    for (const [ratio,expected] of [["1","#NUM!"],["1.1","#NUM!"],["=1/0","#DIV/0!"],["0",0]]) {
      book.editCell(0,0,4,ratio);
      assert.equal((await dest()).cell.value.value,expected,ratio);
    }
    const reopened=openWorkbook(book.save());
    try {assert.equal((await readDestination({readCells:p=>reopened.readCells(p)},selection)).cell.value.value,0);}
    finally {reopened.dispose();}
  } finally {book.dispose();}
});
