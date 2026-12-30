import {test} from "node:test";
import assert from "node:assert/strict";
import {mathWorkbook} from "../../verification/office-oracle/xlsx-integer-cases.mjs";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {gammaWorkbook,cases} from "../../verification/office-oracle/xlsx-gamma-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {gammaFunctions,mathPlan,insertMath,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>gammaFunctions.find(e=>e.name===name);
const plan=(name,args,address="G1")=>mathPlan(entry(name),args,address);
const formula=(name,args)=>plan(name,args).formula;

test("XLSX-561~570 함수 ID, 감마 함수, 양쪽 꼬리 확률과 검정 범위",()=>{
  assert.equal(gammaFunctions.length,10);
  gammaFunctions.forEach((e,i)=>{
    assert.equal(e.id,"xlsx."+(561+i));
    const p=plan(e.name,e.example);
    assert.ok(p.formula.includes(e.name+"("));
    assert.deepEqual(p.formulas,[[p.formula]]);
    assert.equal(p.range,"G1");
  });
  assert.equal(formula("CHISQ.INV.RT","5%, $b$1"),"CHISQ.INV.RT(5%,$B$1)");
  assert.equal(formula("GAMMA.INV","50%,2,3"),"GAMMA.INV(50%,2,3)");
  assert.equal(formula("GAMMA.DIST","1,2,3,true"),"GAMMA.DIST(1,2,3,TRUE)");
  assert.ok(formula("CHISQ.TEST","$a$1:a3,b1:b3").includes("CHISQ.TEST($A$1:A3,B1:B3)"));
});

test("XLSX-561~570 필수 인수, 비율, 검사 범위와 순환 참조 확인",()=>{
  for (const item of gammaFunctions) {
    const args=item.example.split(", ");
    assert.throws(()=>plan(item.name,args.slice(0,item.required-1).join(",")));
    assert.throws(()=>plan(item.name,item.example+",1"));
    for (const bad of ["Other!A1","$G$1","XFE1","1e999","SUM(A1)","1234567890123456"])
      assert.throws(()=>plan(item.name,[bad,...args.slice(1)].join(",")));
  }
  for (const [name,args] of [
    ["GAMMA","1%"],["GAMMALN","A1:A2"],["GAMMA.INV","50%%,1,2"],["GAMMA.DIST","1,,1,TRUE"],
    ["CHISQ.INV","50%,2%"],["CHISQ.DIST.RT","1,A1:A3"],["CHISQ.INV.RT","A1%,1"],
    ["CHISQ.TEST","1,B1:B3"],["CHISQ.TEST","A1:A3,TRUE"],["CHISQ.TEST",'A1:A3,"3"'],
    ["CHISQ.TEST","A1:A3,F1:H2"],["CHISQ.TEST","A3:A1,B1:B3"],["CHISQ.TEST","A1:A4097,B1:B4097"]
  ]) assert.throws(()=>plan(name,args),name+" "+args);
});

test("XLSX-561~570 한국어 Excel 1179건의 분포값·오류와 수식 왕복",async()=>{
  const {bytes,before,after}=await gammaWorkbook();
  assert.equal(cases.length,1179);
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const item of gammaFunctions) assert.ok(xml.includes((item.name==="GAMMALN"?"":"_xlfn.")+item.name+"("),item.name);
  for (const [i,c] of cases.entries()) for (const row of [before[i],after[i]]) {
    assert.equal(row.original,c.formula);
    assert.equal(row.formula,c.gallery);
    if (typeof c.excel==="number") {
      assert.equal(typeof row.result,"number",c.formula);
      assert.ok(Math.abs(row.result-c.excel)<=1e-12*Math.abs(c.excel),c.formula);
    } else assert.equal(row.result,c.excel,c.formula);
  }
});

test("XLSX-562·570 참조 셀의 변경과 오류 복구, 행·열로 나뉜 도수의 대응",async()=>{
  const book=await mathWorkbook();
  try {
    const {sheets,version}=book.readCells({ranges:[]});
    const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"G1:G3"}};
    const formulas=[[formula("GAMMA.DIST","E1,1,2,FALSE")],
      [formula("CHISQ.TEST","A1:A3,E1:E3")],[formula("CHISQ.TEST","A1:A2,A1:B1")]];
    assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas}]}).ok);
    const values=()=>book.readCells({ranges:[target]}).ranges[0].cells.map(([c])=>c.value.value);
    assert.deepEqual(values().slice(0,2),["#NUM!","#DIV/0!"]);
    assert.ok(Math.abs(values()[2]-0.002699796063260191)<1e-15);
    book.editCell(0,0,1,"4");
    assert.equal(values()[2],1);
    for (let i=0;i<3;i++) book.editCell(0,i,4,String(3+i));
    assert.ok(Math.abs(values()[0]-Math.exp(-1.5)/2)<1e-13);
    assert.equal(values()[1],1);
    for (const [value,expected] of [["0","#DIV/0!"],["=SQRT(-1)","#NUM!"],["3",1]]) {
      book.editCell(0,0,4,value);
      assert.equal(values()[1],expected);
    }
  } finally {book.dispose();}
});

test("XLSX-569 오른쪽 꼬리 역함수의 확률 수정, 재열기와 기존 셀 보호",async()=>{
  const book=await mathWorkbook();
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    const selection={sheetId,cells:{anchor:{row:0,col:1}}};
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    const insert=(dest,replace)=>insertMath(api,dest,entry("CHISQ.INV.RT"),"E1,2",replace);
    const dest=()=>readDestination(api,selection);
    const stale=await dest();
    await assert.rejects(insert(stale,false),/확인/);
    book.editCell(0,0,4,"0.3");
    await assert.rejects(insert(stale,true),/변경/);
    assert.equal((await dest()).cell.value.value,1);
    await insert(await dest(),true);
    for (const [ratio,expected] of [["0","#NUM!"],["1.1","#NUM!"],["=1/0","#DIV/0!"],["1",0]]) {
      book.editCell(0,0,4,ratio);
      assert.equal((await dest()).cell.value.value,expected,ratio);
    }
    const reopened=openWorkbook(book.save());
    try {assert.equal((await readDestination({readCells:p=>reopened.readCells(p)},selection)).cell.value.value,0);}
    finally {reopened.dispose();}
  } finally {book.dispose();}
});
