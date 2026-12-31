import {test} from "node:test";
import assert from "node:assert/strict";
import {mathWorkbook} from "../../verification/office-oracle/xlsx-integer-cases.mjs";
import {importTsModule} from "../../verification/import-ts.mjs";
import {forecastWorkbook,forecastBook,cases} from "../../verification/office-oracle/xlsx-forecast-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {forecastFunctions,mathPlan,insertMath,readDestination,readEtsInputs}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>forecastFunctions.find(e=>e.name===name);
const plan=(name,args,address="G1")=>mathPlan(entry(name),args,address);
const formula=(name,args)=>plan(name,args).formula;

const {estimateEts}=await importTsModule("src/adapters/office/xlsxEtsPreview.ts");

test("XLSX-601~610 함수 ID와 단일 및 다중 회귀 출력 범위",()=>{
  assert.equal(forecastFunctions.length,10);
  forecastFunctions.forEach((e,i)=>{
    assert.equal(e.id,"xlsx."+(601+i));
    assert.ok(formula(e.name,e.example).startsWith(e.name+"("));
  });
  assert.equal(plan("TREND","a1:a3,,B1:C3").range,"G1:H3");
  assert.equal(plan("GROWTH","A1:A3,B1:C3,B4:C8").range,"G1:G5");
  assert.equal(plan("TREND","A1:C1,A2:C3,A4:B5").range,"G1:H1");
  assert.equal(plan("LINEST","A1:A4,B1:C4,,true").range,"G1:I5");
  assert.equal(plan("LOGEST","A1:A4,B1:C4,FALSE").formulas[0][2],"INDEX(LOGEST(A1:A4,B1:C4,FALSE),1,3)");
  assert.equal(plan("FREQUENCY","A1:A5,B1:B3").range,"G1:G4");
  assert.equal(formula("FORECAST.ETS.CONFINT","25,$b$1:b24,a1:a24,95%,,0,7"),"FORECAST.ETS.CONFINT(25,$B$1:B24,A1:A24,95%,,0,7)");
});

test("XLSX-601~610 범위 크기와 방향, 순환 참조, 잘못된 입력 차단",()=>{
  for (const [name,args] of [
    ["TREND","A1:A4,B1:B3"],["TREND","A1:B4"],["GROWTH","A1:A4,B1:C4,D1:D4"],
    ["TREND","A1:A4,,1E999"],["LINEST","A1:A4,B1:B4,TRUE,D1"],["LOGEST","A1:A4,B1:B4,2"],
    ["FREQUENCY","A1:A4,G3:G4"],["FREQUENCY","A1:A4,B1:B256"],["GAUSS","A1:B4"],
    ["FORECAST.ETS","4,A1:A4,B1:B3"],["FORECAST.ETS.CONFINT","5,A1:A4,B1:B4,99%%"],
    ["FORECAST.ETS.STAT","A1:A4,B1:B4,G1"],["FORECAST.ETS.SEASONALITY","A1:A4,B1:B4,0,1,2"]
  ]) assert.throws(()=>plan(name,args),name+" "+args);
  assert.throws(()=>plan("LINEST","A1:A4","XFD1"));
  for (const e of forecastFunctions)
    for (const bad of ["Other!A1","$G$1","XFE1","SUM(A1)","1234567890123456"])
      assert.throws(()=>plan(e.name,[bad,...e.example.split(",").slice(1)].join(",")));
});

test("XLSX-601~610 Excel 실측 388건과 저장·재열기, ETS 원식 보존",async()=>{
  const {bytes,before,after}=await forecastWorkbook();
  assert.equal(cases.length,388);
  assert.equal(cases.filter(c=>c.wasm!==undefined).length,41);
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const e of forecastFunctions.filter(e=>e.arity==="ets")) assert.ok(xml.includes("<f>_xlfn."+e.name+"("));
  for (const [i,c] of cases.entries()) for (const row of [before[i],after[i]]) {
    assert.equal(row.original,c.formula);
    assert.equal(row.formula,c.formula);
    if (c.formula.startsWith("FORECAST.ETS")) assert.equal(row.result,"#NAME?");
    else if (typeof c.excel==="number") {
      assert.equal(typeof row.result,"number");
      assert.ok(Math.abs(row.result-c.excel)<=1e-12*Math.abs(c.excel),c.formula);
    } else assert.equal(row.result,c.excel,c.formula);
  }
});

test("XLSX-605~608 선형·계절 시계열 미리보기와 원식 분리, 버전 보호",async()=>{
  const book=await forecastBook();
  try {
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    const dest=await readDestination(api,{sheetId,cells:{anchor:{row:0,col:6}}});
    const preview=(suffix,args)=>readEtsInputs(api,dest,entry("FORECAST.ETS"+suffix),args).then(estimateEts);
    assert.equal(await preview("","25,B11:B34,A11:A34"),55);
    assert.equal(await preview("","27,C11:C34,A11:A34,4"),37);
    assert.equal(await preview(".SEASONALITY","C11:C34,A11:A34"),4);
    assert.equal(await preview(".CONFINT","25,C11:C34,A11:A34,95%"),0);
    await assert.rejects(preview(".STAT","C11:C34,A11:A34,B10,4"),/통계 번호/);
    assert.equal(await preview(".STAT","C11:C34,A11:A34,D10,4"),1);
    await assert.rejects(preview("","0,C11:C34,A11:A34,4"),/미래/);
    await insertMath(api,dest,entry("FORECAST.ETS"),"25,B11:B34,A11:A34",false);
    assert.equal(book.readCells({ranges:[dest.target]}).ranges[0].cells[0][0].formula,"FORECAST.ETS(25,B11:B34,A11:A34)");
    await assert.rejects(preview("","25,B11:B34,A11:A34"),/변경/);
  } finally {book.dispose();}
});

test("XLSX-605~608 중복 시점 집계, 누락 보간, 신뢰수준과 오차 통계",()=>{
  const sample={times:[5,1,2,4,2],values:[10,2,3,8,5],period:0,fill:1,aggregate:1,target:6};
  assert.equal(estimateEts(sample),12);
  assert.equal(estimateEts({...sample,stat:8}),1);
  assert.ok(estimateEts({...sample,fill:0,stat:7})>0);
  const interval=confidence=>estimateEts({...sample,aggregate:7,confidence});
  assert.ok(interval(0.95)>interval(0.8)&&interval(0.8)>0);
  assert.throws(()=>interval(1));
  assert.throws(()=>estimateEts({...sample,times:[10,1,2,4,2]}));
});

test("XLSX-601·609 결과 범위의 기존 셀 보호와 원본 수정 후 재계산",async()=>{
  const book=await mathWorkbook();
  try {
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    const dest=()=>readDestination(api,{sheetId,cells:{anchor:{row:0,col:6}}});
    const read=()=>book.readCells({ranges:[{sheetId,range:{kind:"a1",a1:"G1:G4"}}]}).ranges[0].cells.map(([c])=>c.value.value);
    book.editCell(0,3,6,"42");
    await assert.rejects(insertMath(api,await dest(),entry("FREQUENCY"),"A1:A3,B1:B3",true),/기존 내용/);
    assert.equal(read()[3],42);
    await insertMath(api,await dest(),entry("TREND"),"A1:A3,B1:B3,B1:B3",false);
    const check=expected=>read().forEach((value,i)=>assert.ok(Math.abs(value-expected[i])<=1e-12*Math.abs(expected[i])));
    check([3,4,5,42]);
    book.editCell(0,0,0,"0");
    check([0.5,3,5.5,42]);
  } finally {book.dispose();}
});
