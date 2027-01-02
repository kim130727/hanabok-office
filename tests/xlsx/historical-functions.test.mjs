import {test} from "node:test";
import assert from "node:assert/strict";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {historicalWorkbook,cases,equivalents} from "../../verification/office-oracle/xlsx-historical-cases.mjs";
import {aggregateBook} from "../../verification/office-oracle/xlsx-aggregate-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {historicalFunctions,mathPlan,insertMath,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>historicalFunctions.find(e=>e.name===name);
const plan=(name,args,address="G1")=>mathPlan(entry(name),args,address);
const formula=(name,args)=>plan(name,args).formula;

test("XLSX-761~770 함수 ID, 현대 함수 대응과 참조",()=>{
  assert.equal(historicalFunctions.length,10);
  for (const [i,e] of historicalFunctions.entries()) {
    assert.equal(e.id,"xlsx."+(761+i));
    assert.equal(e.modern,equivalents[e.name]);
    const p=plan(e.name,e.example);
    assert.ok(p.formula.includes(e.name+"("));
    assert.equal(p.range,"G1");
    assert.deepEqual(p.formulas,[[p.formula]]);
  }
  assert.equal(formula("NORMINV","50%, $b$2, 4"),"NORMINV(50%,$B$2,4)");
  assert.equal(formula("NORMSDIST","0"),"NORMSDIST(0)");
  assert.equal(formula("NORMSINV","50%"),"NORMSINV(50%)");
  assert.ok(formula("ZTEST","a1:a3,4,1").includes("ZTEST(A1:A3,4,1)"));
});

test("XLSX-761~770 인수 개수, 범위와 순환 참조 차단",()=>{
  for (const {name,example,required} of historicalFunctions) {
    const args=example.split(",");
    assert.equal(args.length,required);
    for (const bad of ["Other!A1","SUM(A1)","XFE1","$G1","1E999",'"a"&A5','""+1','"a',""])
      assert.throws(()=>plan(name,[bad,...args.slice(1)].join(",")),name+" "+bad);
    assert.throws(()=>plan(name,args.slice(1).join(",")));
    assert.throws(()=>plan(name,example+(name==="ZTEST"?",1,TRUE":",TRUE")));
  }
  for (const [name,args] of [["NORMINV","A1:A3,5,5"],["TINV","5%,G1"],["TTEST","A1:A3,B1:G3,2,1"],
    ["TTEST","A1:A4097,B1:B4097,2,2"],["ZTEST","1,2"],["ZTEST","A2:A3,1,G1"],
    ["WEIBULL","1,2,3,G1"],["POISSON","1,,FALSE"],["CEILING","-1,G1"]])
    assert.throws(()=>plan(name,args),name+" "+args);
});

test("XLSX-761~770 한국어 Excel 실측 3421건과 수식 저장 및 재열기",async()=>{
  const {bytes,before,after}=await historicalWorkbook();
  assert.equal(cases.length,3421);
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const {name,modern} of historicalFunctions) {
    assert.ok(xml.includes(name+"("),name);
    for (const alias of modern.split(" / ")) assert.ok(xml.includes(alias+"("),alias);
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

test("XLSX-761~763 정규분포 중앙값과 확률 경계",async()=>{
  await withResults([["NORMINV","E1,10,2"],["NORMSDIST","0"],["NORMSINV","E1"]],(book,read)=>{
    assert.deepEqual(read(),["#NUM!",0.5,"#NUM!"]);
    book.editCell(0,0,4,"0.5");
    assert.deepEqual(read(),[10,0.5,0]);
    book.editCell(0,0,4,"1");
    assert.deepEqual(read(),["#NUM!",0.5,"#NUM!"]);
  });
});

test("XLSX-764~766·768 포아송·t·와이블 분포의 0 경계",async()=>{
  await withResults([["POISSON","E1,-1,FALSE"],["TDIST","1,1,2"],["TINV","E1,1"],
    ["WEIBULL","E1,1,2,FALSE"]],(book,read)=>{
    assert.ok(Math.abs(read()[0]-Math.E)<1e-12);
    assert.ok(Math.abs(read()[1]-0.5)<1e-12);
    assert.deepEqual(read().slice(2),["#DIV/0!",0]);
    book.editCell(0,0,4,"1");
    assert.equal(read()[0],"#NUM!");
    assert.equal(read()[2],0);
    assert.ok(Math.abs(read()[3]-Math.exp(-0.5)/2)<1e-12);
  });
});

test("XLSX-767·769 표본 크기와 오류 우선순위",async()=>{
  await withResults([["TTEST","E1,A1:A3,2,1"],["ZTEST","E1,4,1"],["ZTEST","A1:A3,4"]],(book,read)=>{
    assert.deepEqual(read(),["#VALUE!","#N/A",0.5]);
    book.editCell(0,0,4,"2");
    assert.deepEqual(read(),["#N/A","#DIV/0!",0.5]);
    book.editCell(0,0,4,"=NA()");
    assert.deepEqual(read(),["#N/A","#N/A",0.5]);
  });
});

test("XLSX-770 배수 부호 변경과 소수 배수 경계",async()=>{
  await withResults([["CEILING","A1,B1"]],(book,read)=>{
    assert.equal(read()[0],3);
    book.editCell(0,0,0,"-4.3");
    book.editCell(0,0,1,"2");
    assert.equal(read()[0],-4);
    book.editCell(0,0,1,"-2");
    assert.equal(read()[0],-6);
    book.editCell(0,0,0,"4.3");
    assert.equal(read()[0],"#NUM!");
    book.editCell(0,0,0,"-0.3");
    book.editCell(0,0,1,"0.1");
    assert.ok(Math.abs(read()[0]+0.3)<1e-15);
    book.editCell(0,0,0,"-0.29999999");
    assert.equal(read()[0],-0.2);
  });
});

test("XLSX-761~770 기존 내용 보호, 분포 입력 변경과 재열기",async()=>{
  const book=await aggregateBook();
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    const selection={sheetId,cells:{anchor:{row:0,col:2}}};
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    const insert=(dest,replace)=>insertMath(api,dest,entry("NORMSDIST"),"E1",replace);
    const dest=()=>readDestination(api,selection);
    const stale=await dest();
    await assert.rejects(insert(stale,false),/확인/);
    book.editCell(0,4,1,"12");
    await assert.rejects(insert(stale,true),/변경/);
    await insert(await dest(),true);
    assert.ok(Math.abs((await dest()).cell.value.value-0.5)<1e-12);
    const reopened=openWorkbook(book.save());
    try {
      reopened.editCell(0,0,4,"1");
      const result=await readDestination({readCells:p=>reopened.readCells(p)},selection);
      assert.ok(Math.abs(result.cell.value.value-0.841344746068543)<1e-12);
    } finally {reopened.dispose();}
  } finally {book.dispose();}
});
