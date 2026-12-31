import {test} from "node:test";
import assert from "node:assert/strict";
import {mathWorkbook} from "../../verification/office-oracle/xlsx-integer-cases.mjs";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {inferenceWorkbook,cases} from "../../verification/office-oracle/xlsx-inference-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {inferenceFunctions,mathPlan,insertMath,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>inferenceFunctions.find(e=>e.name===name);
const plan=(name,args,address="G1")=>mathPlan(entry(name),args,address);
const formula=(name,args)=>plan(name,args).formula;

test("XLSX-581~590 함수 ID, 꼬리 방향, 검정 유형, 표준편차 생략과 확률 입력",()=>{
  assert.equal(inferenceFunctions.length,10);
  inferenceFunctions.forEach((e,i)=>{
    assert.equal(e.id,"xlsx."+(581+i));
    const p=plan(e.name,e.example);
    assert.ok(p.formula.includes(e.name+"("));
    assert.deepEqual(p.formulas,[[p.formula]]);
    assert.equal(p.range,"G1");
  });
  assert.equal(formula("F.INV.RT","5%, $b$1, 10"),"F.INV.RT(5%,$B$1,10)");
  assert.equal(formula("CONFIDENCE.NORM","5%,2,100"),"CONFIDENCE.NORM(5%,2,100)");
  assert.equal(formula("T.DIST","1,2,true"),"T.DIST(1,2,TRUE)");
  assert.ok(formula("T.TEST","$a$1:a3,b1:b3,2,3").includes("T.TEST($A$1:A3,B1:B3,2,3)"));
  assert.ok(formula("Z.TEST","a1:a3,4,2").includes("Z.TEST(A1:A3,4,2)"));
});

test("XLSX-581~590 인수 개수, 비율 위치, 표본 참조와 순환 참조 검사",()=>{
  for (const item of inferenceFunctions) {
    const args=item.example.split(", ");
    assert.throws(()=>plan(item.name,args.slice(0,item.required-1).join(",")));
    assert.throws(()=>plan(item.name,item.example+(item.name==="Z.TEST"?",1,1":",1")));
    for (const bad of ["Other!A1","$G$1","XFE1","1e999","SUM(A1)","1234567890123456"])
      assert.throws(()=>plan(item.name,[bad,...args.slice(1)].join(",")));
  }
  for (const [name,args] of [
    ["T.DIST","1,2%,FALSE"],["T.DIST.RT","A1:A3,2"],["T.INV","50%%,1"],
    ["F.INV.RT","5%,2,A1:A3"],["T.INV.2T","A1%,2"],["CONFIDENCE.NORM","5%,,100"],
    ["F.TEST","1,B1:B3"],["F.TEST","A1:A3,TRUE"],["Z.TEST",'"3",2'],["Z.TEST","A1:A3,2,G1"],
    ["T.TEST","A1:A3,F1:H2,1,2"],["T.TEST","A1:A3,B1:B3,1,C1:C3"],
    ["T.TEST","A1:A4097,B1:B4097,2,3"],["T.TEST","A1:A3,B1:B3,1%,2"]
  ]) assert.throws(()=>plan(name,args),name+" "+args);
});

test("XLSX-581~590 한국어 Excel 1622건의 분포값·오류와 수식 왕복",async()=>{
  const {bytes,before,after}=await inferenceWorkbook();
  assert.equal(cases.length,1622);
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const item of inferenceFunctions) assert.ok(xml.includes("_xlfn."+item.name+"("),item.name);
  for (const [i,c] of cases.entries()) for (const row of [before[i],after[i]]) {
    assert.equal(row.original,c.formula);
    assert.equal(row.formula,c.gallery);
    if (typeof c.excel==="number") {
      assert.equal(typeof row.result,"number",c.formula);
      assert.ok(Math.abs(row.result-c.excel)<=1e-12*Math.abs(c.excel),c.formula);
    } else assert.equal(row.result,c.excel,c.formula);
  }
});

test("XLSX-588·589 표본 편집, 검정 유형 변경과 원본 오류 복구",async()=>{
  const book=await mathWorkbook();
  try {
    const {sheets,version}=book.readCells({ranges:[]});
    const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"G1:G3"}};
    const formulas=[[formula("T.TEST","A1:A3,B1:B3,2,E1")],
      [formula("T.TEST","A1:A2,D1:D3,2,E1")],[formula("Z.TEST","E2:E3,4,2")]];
    assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas}]}).ok);
    const values=()=>book.readCells({ranges:[target]}).ranges[0].cells.map(([c])=>c.value.value);
    book.editCell(0,0,4,"1");
    assert.deepEqual(values(),["#DIV/0!","#N/A","#N/A"]);
    book.editCell(0,0,4,"2");
    assert.ok(Math.abs(values()[0]-0.07048399691022)<1e-13);
    assert.equal(values()[1],"#DIV/0!");
    for (const [row,value,expected] of [[1,"3","#DIV/0!"],[2,"5",0.5],[2,"=1/0","#DIV/0!"],[2,"5",0.5]]) {
      book.editCell(0,row,4,value);
      assert.equal(values()[2],expected);
    }
  } finally {book.dispose();}
});

test("XLSX-586 t분포 역함수의 확률 수정, 재열기와 기존 셀 보호",async()=>{
  const book=await mathWorkbook();
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    const selection={sheetId,cells:{anchor:{row:0,col:1}}};
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    const insert=(dest,replace)=>insertMath(api,dest,entry("T.INV"),"E1,1",replace);
    const dest=()=>readDestination(api,selection);
    const stale=await dest();
    await assert.rejects(insert(stale,false),/확인/);
    book.editCell(0,0,4,"0.3");
    await assert.rejects(insert(stale,true),/변경/);
    assert.equal((await dest()).cell.value.value,1);
    await insert(await dest(),true);
    for (const [ratio,expected] of [["0","#DIV/0!"],["1.1","#NUM!"],["=1/0","#DIV/0!"],["0.5",0]]) {
      book.editCell(0,0,4,ratio);
      assert.equal((await dest()).cell.value.value,expected,ratio);
    }
    const reopened=openWorkbook(book.save());
    try {assert.equal((await readDestination({readCells:p=>reopened.readCells(p)},selection)).cell.value.value,0);}
    finally {reopened.dispose();}
  } finally {book.dispose();}
});
