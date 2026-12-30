import {test} from "node:test";
import assert from "node:assert/strict";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {statisticsBook,statisticsWorkbook,cases} from "../../verification/office-oracle/xlsx-statistics-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {statisticsFunctions,mathPlan,insertMath,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>statisticsFunctions.find(e=>e.name===name);
const plan=(name,args,address="G1")=>mathPlan(entry(name),args,address);
const formula=(name,args)=>plan(name,args).formula;

test("XLSX-531~540 함수 ID, 여러 범위, 표본과 모집단 및 백분율 구분",()=>{
  assert.equal(statisticsFunctions.length,10);
  statisticsFunctions.forEach((e,i)=>{
    assert.equal(e.id,"xlsx."+(531+i));
    const p=plan(e.name,e.example);
    assert.ok(p.formula.includes(e.name+"("));
    assert.deepEqual(p.formulas,[[p.formula]]);
    assert.equal(p.range,"G1");
  });
  assert.equal(formula("AVEDEV","$a$1:a2, b3, 5"),"AVEDEV($A$1:A2,B3,5)");
  assert.equal(formula("TRIMMEAN","a1:b3, 20%"),"TRIMMEAN(A1:B3,20%)");
  assert.equal(formula("TRIMMEAN","a1:b3, $c$1"),"TRIMMEAN(A1:B3,$C$1)");
  assert.equal(formula("STANDARDIZE","A1,2,-1"),"STANDARDIZE(A1,2,-1)");
  assert.equal(formula("SKEW.P","1,2,3,9"),"SKEW.P(1,2,3,9)");
  assert.equal(formula("HARMEAN","1,2,3"),"HARMEAN(1,2,3)");
  assert.ok(formula("HARMEAN","A1:A3,B2").includes("COUNT(A1:A3,B2)"));
  const max=Array(255).fill("1").join(",");
  assert.equal(formula("KURT",max),"KURT("+max+")");
});

test("XLSX-531~540 잘못된 인수 개수, 범위, 백분율과 순환 참조 차단",()=>{
  for (const item of statisticsFunctions) assert.throws(()=>plan(item.name,""));
  for (const [name,args] of [
    ["AVEDEV","1,,2"],["AVERAGEA","Other!A1"],["DEVSQ","A1:G2"],
    ["GEOMEAN","2,3,SUM(A1:A2)"],["HARMEAN","$G$1"],["KURT",Array(256).fill("2").join(",")],
    ["SKEW","XFE1"],["SKEW.P","1,1234567890123456,2"],["SKEW","10%"],
    ["TRIMMEAN","A1:A3"],["TRIMMEAN","1,0.2"],["TRIMMEAN","TRUE,0.2"],
    ["TRIMMEAN","A1:B3,20%%"],["TRIMMEAN","A1:A3,A1%"],["TRIMMEAN","A1:B3,B1:B2"],
    ["TRIMMEAN","A1:B2,10%,20%"],["TRIMMEAN","A1:A3,G1"],["TRIMMEAN","A1:A3,1e999%"],
    ["STANDARDIZE","1,2"],["STANDARDIZE","1,2,3,4"],["STANDARDIZE","1,A1:A3,3"],
    ["STANDARDIZE","1,2,G1"],["STANDARDIZE","1,2,0.2%"]
  ]) assert.throws(()=>plan(name,args),name+" "+args);
});

test("XLSX-531~540 한국어 Excel 354건의 통계값·오류와 수식 왕복",async()=>{
  const {bytes,before,after}=await statisticsWorkbook();
  assert.equal(cases.length,354);
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  assert.ok(xml.includes("_xlfn.SKEW.P("));
  assert.ok(xml.includes("TRIMMEAN(A5:A14,20%)"));
  for (const [i,c] of cases.entries()) for (const row of [before[i],after[i]]) {
    assert.equal(row.original,c.formula);
    assert.equal(row.formula,c.gallery);
    if (typeof c.excel==="number") {
      assert.equal(typeof row.result,"number",c.formula);
      assert.ok(Math.abs(row.result-c.excel)<=1e-12*Math.abs(c.excel),c.formula);
    } else assert.equal(row.result,c.excel,c.formula);
  }
});

test("XLSX-535 숫자 없는 참조와 0, 원본 오류를 구분하고 수정 시 다시 계산",async()=>{
  const book=await statisticsBook();
  try {
    const {sheets,version}=book.readCells({ranges:[]});
    const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"G1"}};
    const formulas=plan("HARMEAN","C2:C3").formulas;
    assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas}]}).ok);
    const result=()=>book.readCells({ranges:[target]}).ranges[0].cells[0][0].value.value;
    assert.equal(result(),"#N/A");
    for (const [value,expected] of [["0","#NUM!"],["-2","#NUM!"],["=1/0","#DIV/0!"],["=SQRT(-1)","#NUM!"],["4",4],["","#N/A"]]) {
      book.editCell(0,1,2,value);
      assert.equal(result(),expected,value);
    }
  } finally {book.dispose();}
});

test("XLSX-536 양끝 제외 수 내림, 비율 수정, 재열기와 기존 셀 보호",async()=>{
  const book=await statisticsBook();
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    const selection={sheetId,cells:{anchor:{row:0,col:1}}};
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    const insert=(dest,replace)=>insertMath(api,dest,entry("TRIMMEAN"),"A5:A14,E1",replace);
    const dest=()=>readDestination(api,selection);
    const stale=await dest();
    await assert.rejects(insert(stale,false),/확인/);
    book.editCell(0,0,4,"0.3");
    await assert.rejects(insert(stale,true),/변경/);
    assert.equal((await dest()).cell.value.value,1);
    await insert(await dest(),true);
    for (const [ratio,expected] of [["0.3",4.375],["0.2",4.375],["0.1",10],["1","#NUM!"],["0.4",3]]) {
      book.editCell(0,0,4,ratio);
      assert.equal((await dest()).cell.value.value,expected,ratio);
    }
    const reopened=openWorkbook(book.save());
    try {assert.equal((await readDestination({readCells:p=>reopened.readCells(p)},selection)).cell.value.value,3);}
    finally {reopened.dispose();}
  } finally {book.dispose();}
});
