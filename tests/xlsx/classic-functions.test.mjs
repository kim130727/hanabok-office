import {test} from "node:test";
import assert from "node:assert/strict";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {classicWorkbook,cases,equivalents} from "../../verification/office-oracle/xlsx-classic-cases.mjs";
import {aggregateBook} from "../../verification/office-oracle/xlsx-aggregate-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {classicFunctions,mathPlan,insertMath,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>classicFunctions.find(e=>e.name===name);
const plan=(name,args,address="G1")=>mathPlan(entry(name),args,address);
const formula=(name,args)=>plan(name,args).formula;

test("XLSX-741~750 함수 ID, 현대 함수 대응과 참조",()=>{
  assert.equal(classicFunctions.length,10);
  for (const [i,e] of classicFunctions.entries()) {
    assert.equal(e.id,"xlsx."+(741+i));
    assert.equal(e.modern,equivalents[e.name]);
    const p=plan(e.name,e.example);
    assert.ok(p.formula.includes(e.name+"("));
    assert.equal(p.range,"G1");
    assert.deepEqual(p.formulas,[[p.formula]]);
  }
  assert.equal(formula("BETADIST","2,1,1,,4"),"BETADIST(2,1,1,,4)");
  assert.equal(formula("CHIINV","5%, $b$2"),"CHIINV(5%,$B$2)");
  assert.ok(formula("BETAINV","50%,2,3").includes("BETAINV(50%,2,3)"));
  assert.ok(formula("CRITBINOM","10,25%,95%").includes("CRITBINOM(10,25%,95%)"));
});

test("XLSX-741~750 잘못된 인수, 범위와 순환 참조 차단",()=>{
  for (const {name,example} of classicFunctions) {
    const args=example.split(",");
    for (const bad of ["Other!A1","SUM(A1)","XFE1","$G1","1E999",'"a"&A5','""+1','"a',""])
      assert.throws(()=>plan(name,[bad,...args.slice(1)].join(",")),name+" "+bad);
    assert.throws(()=>plan(name,args.slice(1).join(",")));
  }
  for (const [name,args] of [["BETADIST","0.5,1,2,TRUE,0,1"],["BETAINV","50%,,2,0,4"],
    ["CHIDIST","A1:A3,2"],["CHITEST","A1:A3,B1:G3"],["CHITEST","A1:A4097,B1:B4097"],
    ["COVAR","1,2"],["COVAR","A1:A3,B1:B4097"],["EXPONDIST","1,2,G1"]])
    assert.throws(()=>plan(name,args),name+" "+args);
});

test("XLSX-741~750 한국어 Excel 실측 2038건과 수식 저장 및 재열기",async()=>{
  const {bytes,before,after}=await classicWorkbook();
  assert.equal(cases.length,2038);
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const {name,modern} of classicFunctions) {
    assert.ok(xml.includes(name+"("),name);
    assert.ok(xml.includes(modern+"("),modern);
  }
  const ties=cases.filter(c=>c.wasm!==undefined);
  assert.equal(ties.length,28);
  for (const c of ties) {
    assert.match(c.formula,/^CRITBINOM\(/);
    assert.equal(Math.abs(c.wasm-c.excel),1);
  }
  for (const [i,c] of cases.entries()) for (const row of [before[i],after[i]]) {
    assert.equal(row.original,c.formula);
    assert.equal(row.formula,c.gallery);
    const expected=c.wasm??c.excel;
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

test("XLSX-741~742 상한만 지정한 구간과 역함수 끝점 재계산",async()=>{
  await withResults([["BETADIST","A1,1,1,,4"],["BETAINV","E1,1,1,,4"]],(book,read)=>{
    assert.deepEqual(read(),[0.75,"#NUM!"]);
    book.editCell(0,0,4,"0.5");
    book.editCell(0,0,0,"2");
    assert.equal(read()[0],0.5);
    assert.ok(Math.abs(read()[1]-2)<1e-14);
    book.editCell(0,0,4,"1");
    assert.equal(read()[1],"#NUM!");
  });
});

test("XLSX-743·749 이항확률과 임계값의 경계 재계산",async()=>{
  await withResults([["BINOMDIST","0,5,B1,FALSE"],["CRITBINOM","10,B1,0.95"]],(book,read)=>{
    assert.deepEqual(read(),["#NUM!","#NUM!"]);
    book.editCell(0,0,1,"0.5");
    assert.ok(Math.abs(read()[0]-1/32)<1e-12);
    assert.equal(read()[1],8);
    book.editCell(0,0,1,"=1/0");
    assert.deepEqual(read(),["#DIV/0!","#DIV/0!"]);
  });
});

test("XLSX-746·748 단일 셀의 빈 값과 오류를 범위 크기보다 먼저 검사",async()=>{
  await withResults(["CHITEST","COVAR"].map(n=>[n,"E1,A1:A3"]),(book,read)=>{
    assert.deepEqual(read(),["#VALUE!","#VALUE!"]);
    book.editCell(0,0,4,"1");
    assert.deepEqual(read(),["#N/A","#N/A"]);
    book.editCell(0,0,4,"=1/0");
    assert.deepEqual(read(),["#DIV/0!","#DIV/0!"]);
  });
});

test("XLSX-741~750 기존 내용 보호, 분포 입력 변경과 재열기",async()=>{
  const book=await aggregateBook();
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    const selection={sheetId,cells:{anchor:{row:0,col:2}}};
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    const insert=(dest,replace)=>insertMath(api,dest,entry("EXPONDIST"),"B1,2,TRUE",replace);
    const dest=()=>readDestination(api,selection);
    const stale=await dest();
    await assert.rejects(insert(stale,false),/확인/);
    book.editCell(0,4,1,"12");
    await assert.rejects(insert(stale,true),/변경/);
    await insert(await dest(),true);
    assert.ok(Math.abs((await dest()).cell.value.value-(1-Math.exp(-2)))<1e-12);
    const reopened=openWorkbook(book.save());
    try {
      reopened.editCell(0,0,1,"0");
      const result=await readDestination({readCells:p=>reopened.readCells(p)},selection);
      assert.equal(result.cell.value.value,0);
    } finally {reopened.dispose();}
  } finally {book.dispose();}
});
