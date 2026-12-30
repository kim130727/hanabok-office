import {test} from "node:test";
import assert from "node:assert/strict";
import {mathWorkbook} from "../../verification/office-oracle/xlsx-integer-cases.mjs";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {regressionWorkbook,cases} from "../../verification/office-oracle/xlsx-regression-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {regressionFunctions,mathPlan,insertMath,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>regressionFunctions.find(e=>e.name===name);
const plan=(name,args,address="G1")=>mathPlan(entry(name),args,address);
const formula=(name,args)=>plan(name,args).formula;

test("XLSX-591~600 함수 ID, 신뢰수준, 관측 쌍과 선형 예측 인수 순서",()=>{
  assert.equal(regressionFunctions.length,10);
  regressionFunctions.forEach((e,i)=>{
    assert.equal(e.id,"xlsx."+(591+i));
    const p=plan(e.name,e.example);
    assert.ok(p.formula.includes(e.name+"("));
    assert.deepEqual(p.formulas,[[p.formula]]);
    assert.equal(p.range,"G1");
  });
  assert.equal(formula("CONFIDENCE.T","5%, $b$1, 10"),"CONFIDENCE.T(5%,$B$1,10)");
  assert.equal(formula("SLOPE","$a$1:a3,b1:b3"),"SLOPE($A$1:A3,B1:B3)");
  assert.equal(formula("FORECAST.LINEAR","e1, a1:a3, $b$1:b3"),"FORECAST.LINEAR(E1,A1:A3,$B$1:B3)");
  assert.equal(formula("CORREL","A1:A4096,B1:B4096"),"CORREL(A1:A4096,B1:B4096)");
});

test("XLSX-591~600 표본 참조, 인수 개수, 백분율과 순환 참조 검사",()=>{
  for (const item of regressionFunctions) {
    const args=item.example.split(", ");
    assert.throws(()=>plan(item.name,args.slice(0,-1).join(",")));
    assert.throws(()=>plan(item.name,item.example+",1"));
    for (const bad of ["Other!A1","$G$1","XFE1","1e999","SUM(A1)","1234567890123456"])
      assert.throws(()=>plan(item.name,[bad,...args.slice(1)].join(",")));
  }
  for (const [name,args] of [
    ["CONFIDENCE.T","5%%,2,10"],["CONFIDENCE.T","5%,2%,10"],["CONFIDENCE.T","A1:A3,2,10"],
    ["CORREL","1,B1:B3"],["PEARSON","A1:A3,TRUE"],["COVARIANCE.P",'A1:A3,"3"'],
    ["COVARIANCE.S","A1:A3,F1:H2"],["STEYX","A1:A4097,B1:B4097"],["RSQ","A1:A3,0.5"],
    ["FORECAST.LINEAR","A1:A2,B1:B3,C1:C3"],["FORECAST.LINEAR","4,2,B1:B3"],
    ["FORECAST.LINEAR","4,A1:A3,3"],["FORECAST.LINEAR","4,A1:A3,G1:G3"]
  ]) assert.throws(()=>plan(name,args),name+" "+args);
});

test("XLSX-591~600 한국어 Excel 1388건의 회귀·상관·공분산과 오류와 수식 왕복",async()=>{
  const {bytes,before,after}=await regressionWorkbook();
  assert.equal(cases.length,1388);
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  const modern=["CONFIDENCE.T","COVARIANCE.P","COVARIANCE.S","FORECAST.LINEAR"];
  for (const {name} of regressionFunctions) {
    const prefix=modern.includes(name)?"_xlfn.":"";
    assert.ok(xml.includes("<f>"+prefix+name+"("),name);
  }
  for (const [i,c] of cases.entries()) for (const row of [before[i],after[i]]) {
    assert.equal(row.original,c.formula);
    assert.equal(row.formula,c.formula);
    if (typeof c.excel==="number") {
      assert.equal(typeof row.result,"number",c.formula);
      assert.ok(Math.abs(row.result-c.excel)<=1e-12*Math.abs(c.excel),c.formula);
    } else assert.equal(row.result,c.excel,c.formula);
  }
});

test("XLSX-592~599 숫자 쌍 추가와 누락, 모집단·표본 및 표준오차 경계",async()=>{
  const book=await mathWorkbook();
  try {
    const {sheets,version}=book.readCells({ranges:[]});
    const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"G1:G5"}};
    const formulas=["CORREL","COVARIANCE.P","COVARIANCE.S","SLOPE","STEYX"].map(name=>[formula(name,"A1:A3,E1:E3")]);
    assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas}]}).ok);
    const values=()=>book.readCells({ranges:[target]}).ranges[0].cells.map(([c])=>c.value.value);
    const div="#DIV/0!";
    book.editCell(0,0,4,"3");
    assert.deepEqual(values(),[div,0,div,div,div]);
    book.editCell(0,2,4,"1");
    assert.deepEqual(values(),[-1,-1,-2,-1,div]);
    book.editCell(0,1,4,"2");
    assert.deepEqual(values(),[-1,-2/3,-1,-1,0]);
    book.editCell(0,1,4,"=1/0");
    assert.deepEqual(values(),Array(5).fill(div));
    book.editCell(0,1,4,"누락");
    assert.deepEqual(values(),[-1,-1,-2,-1,div]);
  } finally {book.dispose();}
});

test("XLSX-600 새 x값과 관측 y 수정, 재열기와 기존 셀 보호",async()=>{
  const book=await mathWorkbook();
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    const selection={sheetId,cells:{anchor:{row:0,col:2}}};
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    const insert=(dest,replace)=>insertMath(api,dest,entry("FORECAST.LINEAR"),"E1,A1:A3,B1:B3",replace);
    const dest=()=>readDestination(api,selection);
    const stale=await dest();
    await assert.rejects(insert(stale,false),/확인/);
    book.editCell(0,0,4,"0.3");
    await assert.rejects(insert(stale,true),/변경/);
    assert.equal((await dest()).cell.value.value,3);
    await insert(await dest(),true);
    for (const [x,expected] of [["0",2],["-1",1],["=1/0","#DIV/0!"],["4",6]]) {
      book.editCell(0,0,4,x);
      assert.equal((await dest()).cell.value.value,expected,x);
    }
    book.editCell(0,0,0,"5");
    book.editCell(0,1,0,"6");
    book.editCell(0,2,0,"7");
    assert.equal((await dest()).cell.value.value,8);
    const reopened=openWorkbook(book.save());
    try {assert.equal((await readDestination({readCells:p=>reopened.readCells(p)},selection)).cell.value.value,8);}
    finally {reopened.dispose();}
  } finally {book.dispose();}
});
