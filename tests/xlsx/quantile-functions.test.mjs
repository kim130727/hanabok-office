import {test} from "node:test";
import assert from "node:assert/strict";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {quantileBook,quantileWorkbook,cases} from "../../verification/office-oracle/xlsx-quantile-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {quantileFunctions,mathPlan,insertMath,readModeCount,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>quantileFunctions.find(e=>e.name===name);
const plan=(name,args,address="G1",rows)=>mathPlan(entry(name),args,address,undefined,undefined,undefined,rows);
const formula=(name,args)=>plan(name,args).formula;

test("XLSX-541~550 명령 ID, 분위수·순위·동점과 선택 인수",()=>{
  assert.equal(quantileFunctions.length,10);
  quantileFunctions.forEach((e,i)=>{
    assert.equal(e.id,"xlsx."+(541+i));
    const p=plan(e.name,e.example,"G1",1);
    assert.ok(p.formula.includes(e.name+"("));
    assert.equal(p.range,"G1");
  });
  assert.equal(formula("PERCENTILE.EXC","$a$1:a4, 25%"),"PERCENTILE.EXC($A$1:A4,25%)");
  assert.ok(formula("PERCENTRANK.INC","A1:A3,2").includes("PERCENTRANK.INC(A1:A3,2)"));
  assert.ok(formula("PERCENTRANK.EXC","A1:A3,2,5").includes("PERCENTRANK.EXC(A1:A3,2,5)"));
  assert.ok(formula("RANK.AVG","2,a1:b3,1").includes("RANK.AVG(2,A1:B3,1)"));
  assert.equal(formula("QUARTILE.EXC","a1:b3,2"),"QUARTILE.EXC(A1:B3,2)");
  assert.equal(formula("STDEVA","A1:A3, true, \"3\""),'STDEVA(A1:A3,TRUE,"3")');
  assert.equal(formula("STDEVPA","A1:A3"),"STDEVPA(A1:A3)");
  assert.equal(formula("VARA","A1:A3,B1:B3"),"VARA(A1:A3,B1:B3)");
  const modes=plan("MODE.MULT","9,3,5,5,3,9");
  assert.equal(modes.range,"G1:G3");
  assert.equal(modes.formulas[2][0],"INDEX(MODE.MULT(9,3,5,5,3,9),3,1)");
  assert.equal(plan("MODE.MULT","1,2,3").range,"G1");
});

test("XLSX-541~550 인수 순서와 범위, 순환 참조, 출력 상한 검사",()=>{
  for (const e of quantileFunctions) assert.throws(()=>plan(e.name,""));
  for (const [name,args] of [
    ["PERCENTILE.EXC","1,0.5"],["PERCENTILE.EXC","A1:B3,50%%"],["PERCENTILE.EXC","A1:A3,C1:C3"],
    ["PERCENTRANK.INC","A1:A2"],["PERCENTRANK.EXC","1,2,3"],["PERCENTRANK.INC","A1:B3,2,3,4"],
    ["QUARTILE.INC","A1:G1,1"],["QUARTILE.EXC","Other!A1:B3,2"],["QUARTILE.INC","A1:B3,1%"],
    ["RANK.AVG","A1:B2,A1:A3"],["RANK.AVG","1,2"],["RANK.AVG","2,A1:B3,C1:C2"],
    ["MODE.MULT","A1:A1025"],["MODE.MULT","A1:A600,B1:B500"],["MODE.MULT","A1,SUM(A2)"],
    ["MODE.MULT","1234567890123456"],["MODE.MULT","A1,"],["MODE.MULT","G2:G3"],
    ["VARA",Array(256).fill("1").join(",")],["STDEVA","A1,,B3"],["STDEVPA","XFE3"]
  ]) assert.throws(()=>plan(name,args,"G1",3),name+" "+args);
  assert.throws(()=>plan("MODE.MULT","A1:A600","G1",257),/256/);
  assert.throws(()=>plan("MODE.MULT","A1:A4","G1048576",2),/시트/);
});

test("XLSX-541~550 한국어 Excel 원식 543건과 수식·오류·OOXML 왕복 비교",async()=>{
  const {bytes,before,after}=await quantileWorkbook();
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  assert.equal(cases.length,543);
  for (const e of quantileFunctions.slice(0,7))
    assert.ok(xml.includes("_xlfn."+e.name+"("),e.name);
  for (const [i,c] of cases.entries()) for (const row of [before[i],after[i]]) {
    assert.equal(row.original,c.formula);
    assert.equal(row.formula,c.gallery);
    if (typeof c.excel==="number") {
      assert.equal(typeof row.result,"number",c.formula);
      assert.ok(Math.abs(row.result-c.excel)<=1e-12*Math.abs(c.excel),c.formula);
    } else assert.equal(row.result,c.excel,c.formula);
  }
});

test("XLSX-547 최빈값 수와 순서, 원본 변경 및 기존 결과 범위 보호",async()=>{
  const book=await quantileBook();
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    const selection={sheetId,cells:{anchor:{row:0,col:6}}};
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    const dest=()=>readDestination(api,selection);
    const insert=target=>insertMath(api,target,entry("MODE.MULT"),"$B$5:$B$12",false);
    const read=b=>b.readCells({ranges:[{sheetId,range:{kind:"a1",a1:"G1:G4"}}]}).ranges[0].cells.flat().map(c=>c.value.value);
    const stale=await dest();
    assert.equal(await readModeCount(api,stale,"B5:B12"),3);
    assert.equal(await readModeCount(api,stale,"B5:B12,D3"),1);
    assert.equal(await readModeCount(api,stale,"A1:A3,B1:B3,4,5"),3);
    book.editCell(0,2,6,"보호");
    await assert.rejects(insert(stale),/변경/);
    await assert.rejects(insert(await dest()),/기존 내용/);
    book.editCell(0,2,6,"");
    book.editCell(0,3,6,"범위 밖");
    await insert(await dest());
    assert.deepEqual(read(book),[9,3,5,"범위 밖"]);
    book.editCell(0,4,1,"3");
    assert.deepEqual(read(book),[3,"#REF!","#REF!","범위 밖"]);
    book.editCell(0,4,1,"9");
    const reopened=openWorkbook(book.save());
    try {assert.deepEqual(read(reopened),[9,3,5,"범위 밖"]);}
    finally {reopened.dispose();}
  } finally {book.dispose();}
});

test("XLSX-542~546 빈 범위·한 값·동점·입력 오류에 따른 순위 재계산",async()=>{
  const book=await quantileBook();
  try {
    const {sheets,version}=book.readCells({ranges:[]});
    const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"G1:I1"}};
    const formulas=[formula("PERCENTRANK.INC","E1:E3,3"),formula("PERCENTRANK.EXC","E1:E3,3"),formula("RANK.AVG","3,E1:E3")];
    assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas:[formulas]}]}).ok);
    const read=()=>book.readCells({ranges:[target]}).ranges[0].cells.flat().map(c=>c.value.value);
    assert.deepEqual(read(),["#N/A","#N/A","#N/A"]);
    book.editCell(0,0,4,"3");
    assert.deepEqual(read(),[1,1,1]);
    book.editCell(0,1,4,"4");
    book.editCell(0,2,4,"3");
    assert.deepEqual(read(),[0,0.25,2.5]);
    book.editCell(0,1,4,"=1/0");
    assert.deepEqual(read(),["#DIV/0!","#DIV/0!","#DIV/0!"]);
    book.editCell(0,1,4,"2");
    assert.deepEqual(read(),[0.5,0.5,1.5]);
  } finally {book.dispose();}
});
