import {test} from "node:test";
import assert from "node:assert/strict";
import {mathWorkbook} from "../../verification/office-oracle/xlsx-integer-cases.mjs";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {distributionWorkbook,cases} from "../../verification/office-oracle/xlsx-distribution-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {distributionFunctions,mathPlan,insertMath,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>distributionFunctions.find(e=>e.name===name);
const plan=(name,args,address="G1")=>mathPlan(entry(name),args,address);
const formula=(name,args)=>plan(name,args).formula;

test("XLSX-551~560 함수 ID, 누적 인수, 역함수 백분율과 선택 구간",()=>{
  assert.equal(distributionFunctions.length,10);
  distributionFunctions.forEach((e,i)=>{
    assert.equal(e.id,"xlsx."+(551+i));
    const p=plan(e.name,e.example);
    assert.ok(p.formula.includes(e.name+"("));
    assert.deepEqual(p.formulas,[[p.formula]]);
    assert.equal(p.range,"G1");
  });
  assert.equal(formula("NORM.DIST","$a$1,b1,1,false"),"NORM.DIST($A$1,B1,1,FALSE)");
  assert.equal(formula("NORM.S.INV","97.5%"),"NORM.S.INV(97.5%)");
  assert.ok(formula("BETA.INV","50%,2,3,,4").includes("BETA.INV(50%,2,3,,4)"));
  assert.ok(formula("BETA.DIST","A2,1,2,TRUE,-1").includes("BETA.DIST(A2,1,2,TRUE,-1)"));
});

test("XLSX-551~560 필수 인수 누락, 범위, 잘못된 비율과 순환 참조 차단",()=>{
  for (const item of distributionFunctions) {
    const args=item.example.split(", ");
    assert.throws(()=>plan(item.name,args.slice(0,item.required-1).join(",")));
    assert.throws(()=>plan(item.name,item.example+",1,2,3"));
    for (const bad of ["Other!A1","A1:A3","$G$1","XFE1","1e999","SUM(A1)","1234567890123456"])
      assert.throws(()=>plan(item.name,[bad,...args.slice(1)].join(",")));
  }
  for (const [name,args] of [
    ["NORM.S.INV","50%%"],["NORM.S.INV","A1%"],["NORM.INV","0.5,1,5%"],
    ["LOGNORM.DIST","1,,1,FALSE"],["EXPON.DIST","2,1,1%"],["WEIBULL.DIST","0,1,,TRUE"],
    ["BETA.DIST","0,2,3,,0,4"],["BETA.DIST","0,2,3,FALSE,0,G1"],["BETA.INV","50%,,2,0,4"],
    ["BETA.INV","0.5,2,3,,A1:B2"],["BETA.INV","50%,2,3,0,"]
  ]) assert.throws(()=>plan(name,args),name+" "+args);
});

test("XLSX-551~560 한국어 Excel 730건의 분포값·오류와 수식 왕복",async()=>{
  const {bytes,before,after}=await distributionWorkbook();
  assert.equal(cases.length,730);
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const item of distributionFunctions) assert.ok(xml.includes("_xlfn."+item.name+"("),item.name);
  for (const [i,c] of cases.entries()) for (const row of [before[i],after[i]]) {
    assert.equal(row.original,c.formula);
    assert.equal(row.formula,c.gallery);
    if (typeof c.excel==="number") {
      assert.equal(typeof row.result,"number",c.formula);
      assert.ok(Math.abs(row.result-c.excel)<=1e-12*Math.abs(c.excel),c.formula);
    } else assert.equal(row.result,c.excel,c.formula);
  }
});

test("XLSX-558~560 참조 셀을 수정하면 구간 경계, 밀도와 입력 오류를 다시 계산",async()=>{
  const book=await mathWorkbook();
  try {
    const {sheets,version}=book.readCells({ranges:[]});
    const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"G1:G3"}};
    const formulas=[[formula("WEIBULL.DIST","E1,1,2,FALSE")],
      [formula("BETA.DIST","E1,1,1,E2,0,2")],[formula("BETA.INV","E1,1,1")]];
    assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas}]}).ok);
    const values=()=>book.readCells({ranges:[target]}).ranges[0].cells.map(([c])=>c.value.value);
    assert.deepEqual(values(),[0,"#NUM!","#NUM!"]);
    book.editCell(0,0,4,"0.5");
    assert.ok(Math.abs(values()[0]-Math.exp(-0.25)/2)<1e-12);
    for (const value of values().slice(1)) assert.ok(Math.abs(value-0.5)<=0.5e-12);
    book.editCell(0,0,4,"2");
    assert.deepEqual(values().slice(1),[0,"#NUM!"]);
    book.editCell(0,1,4,"1");
    assert.equal(values()[1],1);
    book.editCell(0,0,4,"=1/0");
    assert.deepEqual(values(),Array(3).fill("#DIV/0!"));
  } finally {book.dispose();}
});

test("XLSX-554 표준정규 역함수의 확률 수정, 재열기와 기존 셀 보호",async()=>{
  const book=await mathWorkbook();
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    const selection={sheetId,cells:{anchor:{row:0,col:1}}};
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    const insert=(dest,replace)=>insertMath(api,dest,entry("NORM.S.INV"),"E1",replace);
    const dest=()=>readDestination(api,selection);
    const stale=await dest();
    await assert.rejects(insert(stale,false),/확인/);
    book.editCell(0,0,4,"0.3");
    await assert.rejects(insert(stale,true),/변경/);
    assert.equal((await dest()).cell.value.value,1);
    await insert(await dest(),true);
    for (const [ratio,expected] of [["0","#NUM!"],["1","#NUM!"],["=1/0","#DIV/0!"],["0.5",0]]) {
      book.editCell(0,0,4,ratio);
      assert.equal((await dest()).cell.value.value,expected,ratio);
    }
    const reopened=openWorkbook(book.save());
    try {assert.equal((await readDestination({readCells:p=>reopened.readCells(p)},selection)).cell.value.value,0);}
    finally {reopened.dispose();}
  } finally {book.dispose();}
});
