import {test} from "node:test";
import assert from "node:assert/strict";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {aggregateWorkbook,aggregateBook,cases,equivalents} from "../../verification/office-oracle/xlsx-aggregate-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {aggregateFunctions,mathPlan,insertMath,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>aggregateFunctions.find(e=>e.name===name);
const plan=(name,args,address="G1")=>mathPlan(entry(name),args,address);
const formula=(name,args)=>plan(name,args).formula;

test("XLSX-731~740 함수 ID, 현대 함수 대응과 참조",()=>{
  assert.equal(aggregateFunctions.length,10);
  for (const [i,e] of aggregateFunctions.entries()) {
    assert.equal(e.id,"xlsx."+(731+i));
    assert.equal(e.modern,equivalents[e.name]);
    const p=plan(e.name,e.example);
    assert.ok(p.formula.includes(e.name+"("));
    assert.equal(p.range,"G1");
    assert.deepEqual(p.formulas,[[p.formula]]);
  }
  assert.equal(formula("STDEV",'$a$5:a11, 1'),'STDEV($A$5:A11,1)');
  assert.equal(formula("FORECAST","4,a1:a3,b1:b3"),"FORECAST(4,A1:A3,B1:B3)");
  assert.ok(formula("PERCENTILE","a1:a3,25%").includes("PERCENTILE(A1:A3,25%)"));
});

test("XLSX-731~740 잘못된 인수, 범위와 순환 참조 차단",()=>{
  for (const {name,example,arity} of aggregateFunctions) {
    const args=example.split(",");
    for (const bad of ["Other!A1","SUM(A1)","XFE1","$G1","1E999",'"a"&A5','""+1','"a',""])
      assert.throws(()=>plan(name,[bad,...args.slice(1)].join(",")),name+" "+bad);
    if (arity==="many") {
      assert.throws(()=>plan(name,Array(256).fill(1).join(",")));
      assert.ok(plan(name,Array(255).fill(1).join(",")));
    } else assert.throws(()=>plan(name,"1"));
  }
  for (const [name,args] of [["RANK","1,2"],["RANK","1,A1:G3"],["RANK","1,A1:A3,0,1"],
    ["PERCENTILE","1,25%"],["PERCENTRANK","A1:B3,2,G1"],["QUARTILE","A1:B2,A1:A3"],
    ["MODE","H2:A1"],["FORECAST","1,A1:A2,3"],["FORECAST","1,A1:A2,B1:B4097"]])
    assert.throws(()=>plan(name,args),name+" "+args);
});

test("XLSX-731~740 한국어 Excel 실측 1900건과 수식 저장 및 재열기",async()=>{
  const {bytes,before,after}=await aggregateWorkbook();
  assert.equal(cases.length,1900);
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const {name,modern} of aggregateFunctions) {
    assert.ok(xml.includes(name+"("),name);
    assert.ok(xml.includes(modern+"("),modern);
  }
  for (const [i,c] of cases.entries()) for (const row of [before[i],after[i]]) {
    assert.equal(row.original,c.formula);
    assert.equal(row.formula,c.gallery);
    const expected=c.excel;
    if (typeof expected==="number") {
      assert.equal(typeof row.result,"number",c.formula);
      assert.ok(Math.abs(row.result-expected)<=1e-12*Math.abs(expected),c.formula);
    } else assert.equal(row.result,expected,c.formula);
  }
});

async function withResults(inputs,check) {
  const book=await aggregateBook();
  try {
    const {sheets,version}=book.readCells({ranges:[]});
    const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"G1:G"+inputs.length}};
    const formulas=inputs.map(([name,args],i)=>[plan(name,args,"G"+(i+1)).formula]);
    assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas}]}).ok);
    const read=()=>book.readCells({ranges:[target]}).ranges[0].cells.map(([c])=>c.value.value);
    await check(book,read);
  } finally {book.dispose();}
}

test("XLSX-731~734 표본과 모집단의 분산 및 표준편차",async()=>{
  await withResults(["STDEV","STDEVP","VAR","VARP"].map(n=>[n,"A1:A3"]),(book,read)=>{
    assert.deepEqual(read(),[1,Math.sqrt(2/3),1,2/3]);
    book.editCell(0,0,0,"");
    book.editCell(0,1,0,"");
    assert.deepEqual(read(),["#DIV/0!",0,"#DIV/0!",0]);
  });
});

test("XLSX-735~738 동점, 빈 범위, 오류와 인수 우선순위",async()=>{
  await withResults([["RANK","2,A5:A10"],["RANK","2,A5:A10,1"],["RANK","2,A5:A10,E1"],
    ["PERCENTILE","A5:A10,50%"],["PERCENTRANK","E1:E3,2"],["QUARTILE","A5:A10,-0.1"]],(book,read)=>{
    assert.deepEqual(read(),[3,3,3,2,"#N/A","#NUM!"]);
    book.editCell(0,0,4,"2");
    assert.deepEqual(read(),[3,3,3,2,1,"#NUM!"]);
    book.editCell(0,4,0,"=1/0");
    assert.deepEqual(read(),["#DIV/0!","#DIV/0!","#DIV/0!","#DIV/0!",1,"#DIV/0!"]);
    book.editCell(0,0,4,"x");
    assert.equal(read()[2],"#VALUE!");
  });
});

test("XLSX-739 최빈값 동점과 텍스트·논리값 제외",async()=>{
  await withResults([["MODE","A5:A10"],["MODE",'"2",TRUE,A5:A10'],["MODE",'"a",TRUE'],
    ["MODE","C3,1"]],(book,read)=>{
    assert.deepEqual(read(),[4,4,"#N/A","#N/A"]);
    book.editCell(0,4,0,"1");
    book.editCell(0,2,2,"1");
    assert.deepEqual(read(),[1,1,"#N/A",1]);
  });
});

test("XLSX-731~740 기존 내용 보호, 회귀 입력 변경과 재열기",async()=>{
  const book=await aggregateBook();
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    const selection={sheetId,cells:{anchor:{row:0,col:2}}};
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    const insert=(dest,replace)=>insertMath(api,dest,entry("FORECAST"),"4,A1:A3,B1:B3",replace);
    const dest=()=>readDestination(api,selection);
    const stale=await dest();
    await assert.rejects(insert(stale,false),/확인/);
    book.editCell(0,4,1,"12");
    await assert.rejects(insert(stale,true),/변경/);
    await insert(await dest(),true);
    assert.equal((await dest()).cell.value.value,6);
    const reopened=openWorkbook(book.save());
    try {
      reopened.editCell(0,2,0,"8");
      const result=await readDestination({readCells:p=>reopened.readCells(p)},selection);
      assert.ok(Math.abs(result.cell.value.value-10)<1e-10);
    } finally {reopened.dispose();}
  } finally {book.dispose();}
});
