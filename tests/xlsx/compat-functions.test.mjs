import {test} from "node:test";
import assert from "node:assert/strict";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {compatWorkbook,cases,equivalents} from "../../verification/office-oracle/xlsx-compat-cases.mjs";
import {aggregateBook} from "../../verification/office-oracle/xlsx-aggregate-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {compatFunctions,mathPlan,insertMath,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>compatFunctions.find(e=>e.name===name);
const plan=(name,args,address="G1")=>mathPlan(entry(name),args,address);
const formula=(name,args)=>plan(name,args).formula;

test("XLSX-751~760 함수 ID, 현대 함수 대응과 참조",()=>{
  assert.equal(compatFunctions.length,10);
  for (const [i,e] of compatFunctions.entries()) {
    assert.equal(e.id,"xlsx."+(751+i));
    assert.equal(e.modern,equivalents[e.name]);
    const p=plan(e.name,e.example);
    assert.ok(p.formula.includes(e.name+"("));
    assert.equal(p.range,"G1");
    assert.deepEqual(p.formulas,[[p.formula]]);
  }
  assert.equal(formula("FINV","5%, $b$2, 4"),"FINV(5%,$B$2,4)");
  assert.equal(formula("GAMMAINV","25%,2,3"),"GAMMAINV(25%,2,3)");
  assert.equal(formula("LOGINV","50%,0,1"),"LOGINV(50%,0,1)");
  assert.ok(formula("NEGBINOMDIST","2,3,50%").includes("NEGBINOMDIST(2,3,50%)"));
});

test("XLSX-751~760 인수 개수, 범위와 순환 참조 차단",()=>{
  for (const {name,example,required} of compatFunctions) {
    const args=example.split(",");
    assert.equal(args.length,required);
    for (const bad of ["Other!A1","SUM(A1)","XFE1","$G1","1E999",'"a"&A5','""+1','"a',""])
      assert.throws(()=>plan(name,[bad,...args.slice(1)].join(",")),name+" "+bad);
    assert.throws(()=>plan(name,args.slice(1).join(",")));
    assert.throws(()=>plan(name,example+",TRUE"));
  }
  for (const [name,args] of [["FDIST","A1:A3,5,5"],["FINV","5%,G1,4"],["FTEST","A1:A3,B1:G3"],
    ["FTEST","A1:A4097,B1:B4097"],["FTEST","1,2"],["NORMDIST","1,0,1,G1"],
    ["HYPGEOMDIST","1,2,3,G1"],["GAMMADIST","1,,2,FALSE"]])
    assert.throws(()=>plan(name,args),name+" "+args);
});

test("XLSX-751~760 한국어 Excel 실측 2590건과 수식 저장 및 재열기",async()=>{
  const {bytes,before,after}=await compatWorkbook();
  assert.equal(cases.length,2590);
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const {name,modern} of compatFunctions) {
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

test("XLSX-751~753 F분포 오른쪽 꼬리와 단일 셀 오류 우선순위",async()=>{
  await withResults([["FDIST","B1,5,5"],["FINV","50%,5,5"],["FTEST","E1,A1:A3"]],(book,read)=>{
    assert.ok(Math.abs(read()[0]-0.5)<1e-12);
    assert.ok(Math.abs(read()[1]-1)<1e-12);
    assert.equal(read()[2],"#VALUE!");
    book.editCell(0,0,4,"1");
    assert.equal(read()[2],"#DIV/0!");
    book.editCell(0,0,4,"=NA()");
    assert.equal(read()[2],"#N/A");
  });
});

test("XLSX-754~755 감마 밀도와 누적확률의 0 경계",async()=>{
  await withResults([["GAMMADIST","E1,1,2,FALSE"],["GAMMADIST","E1,1,2,TRUE"],
    ["GAMMAINV","E1,1,2"]],(book,read)=>{
    assert.deepEqual(read(),["#NUM!",0,0]);
    book.editCell(0,0,4,"0.5");
    assert.ok(Math.abs(read()[0]-Math.exp(-0.25)/2)<1e-12);
    assert.ok(Math.abs(read()[1]-(1-Math.exp(-0.25)))<1e-12);
    assert.ok(Math.abs(read()[2]-2*Math.log(2))<1e-12);
  });
});

test("XLSX-756·759 초기하분포와 음이항분포의 고정 확률질량",async()=>{
  await withResults([["HYPGEOMDIST","E1,0,2,10"],["HYPGEOMDIST","E1,4,5,8"],
    ["NEGBINOMDIST","2,3,E1"]],(book,read)=>{
    assert.deepEqual(read(),[1,0,"#NUM!"]);
    book.editCell(0,0,4,"0.5");
    assert.ok(Math.abs(read()[2]-6/32)<1e-12);
    book.editCell(0,0,4,"1");
    assert.equal(read()[0],0);
    assert.ok(Math.abs(read()[1]-5/70)<1e-12);
    assert.equal(read()[2],"#NUM!");
    book.editCell(0,0,4,"=1/0");
    assert.deepEqual(read(),Array(3).fill("#DIV/0!"));
  });
});

test("XLSX-757·758·760 로그정규 누적값과 정규 밀도",async()=>{
  await withResults([["LOGINV","50%,0,1"],["LOGNORMDIST","B1,0,1"],
    ["NORMDIST","0,0,1,FALSE"]],(book,read)=>{
    assert.ok(Math.abs(read()[0]-1)<1e-12);
    assert.ok(Math.abs(read()[1]-0.5)<1e-12);
    assert.ok(Math.abs(read()[2]-1/Math.sqrt(2*Math.PI))<1e-12);
    book.editCell(0,0,1,"0");
    assert.equal(read()[1],"#NUM!");
  });
});

test("XLSX-751~760 기존 내용 보호, 분포 입력 변경과 재열기",async()=>{
  const book=await aggregateBook();
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    const selection={sheetId,cells:{anchor:{row:0,col:2}}};
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    const insert=(dest,replace)=>insertMath(api,dest,entry("LOGNORMDIST"),"B1,0,1",replace);
    const dest=()=>readDestination(api,selection);
    const stale=await dest();
    await assert.rejects(insert(stale,false),/확인/);
    book.editCell(0,4,1,"12");
    await assert.rejects(insert(stale,true),/변경/);
    await insert(await dest(),true);
    assert.ok(Math.abs((await dest()).cell.value.value-0.5)<1e-12);
    const reopened=openWorkbook(book.save());
    try {
      reopened.editCell(0,0,1,"0");
      const result=await readDestination({readCells:p=>reopened.readCells(p)},selection);
      assert.equal(result.cell.value.value,"#NUM!");
    } finally {reopened.dispose();}
  } finally {book.dispose();}
});
