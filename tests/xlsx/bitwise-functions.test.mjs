import {test} from "node:test";
import assert from "node:assert/strict";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {bitwiseWorkbook,bitwiseBook,cases} from "../../verification/office-oracle/xlsx-bitwise-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {bitwiseFunctions,mathPlan,insertMath,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>bitwiseFunctions.find(e=>e.name===name);
const plan=(name,args,address="G1")=>mathPlan(entry(name),args,address);
const formula=(name,args)=>plan(name,args).formula;

test("XLSX-671~680 함수 ID, 8진수 표기와 선택 인수",()=>{
  assert.equal(bitwiseFunctions.length,10);
  for (const [i,e] of bitwiseFunctions.entries()) {
    assert.equal(e.id,"xlsx."+(671+i));
    const p=plan(e.name,e.example);
    assert.ok(p.formula.includes(e.name+"("));
    assert.equal(p.range,"G1");
    assert.deepEqual(p.formulas,[[p.formula]]);
  }
  assert.equal(formula("BITAND","12, 10"),"BITAND(12,10)");
  assert.equal(formula("OCT2BIN",'"17", 8'),'OCT2BIN("17",8)');
  assert.equal(formula("OCT2DEC",'"000010"'),'OCT2DEC("000010")');
  assert.ok(formula("OCT2HEX",'"377", $b$6').includes('OCT2HEX("377",$B$6)'));
});

test("XLSX-671~680 잘못된 인수, 범위와 순환 참조 차단",()=>{
  for (const e of bitwiseFunctions) {
    const args=e.example.split(",");
    assert.throws(()=>plan(e.name,args.slice(0,e.required-1).join(",")));
    assert.throws(()=>plan(e.name,e.example+",0,0,0"));
    for (const bad of ["Other!A1","$G$1","XFE1","SUM(A1)","A1:XFD1048576","1E999","1234567890123456",
      '"a"&A5','"m","s")','""+1','"a','"'+"a".repeat(256)+'"'])
      assert.throws(()=>plan(e.name,[bad,...args.slice(1)].join(",")),e.name+" "+bad);
  }
  for (const [name,args] of [
    ["BITAND","12,Other!A1"],["BITXOR","1,G1"],["BITRSHIFT","1,A1:A2"],
    ["OCT2DEC","FF"],["BITLSHIFT","A1,4%"],["DELTA",'"1010",'],["OCT2HEX",'"10",G1']
  ]) assert.throws(()=>plan(name,args),name+" "+args);
});

test("XLSX-671~680 한국어 Excel 실측 2276건과 수식 저장 및 재열기",async()=>{
  const {bytes,before,after}=await bitwiseWorkbook();
  assert.equal(cases.length,2276);
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const {name} of bitwiseFunctions) assert.ok(xml.includes((name.startsWith("BIT")?"_xlfn.":"")+name+"("),name);
  for (const [i,c] of cases.entries()) for (const row of [before[i],after[i]]) {
    assert.equal(row.original,c.formula);
    assert.equal(row.formula,c.gallery);
    assert.equal(row.result,c.excel,c.formula);
  }
});

async function withResults(inputs,check) {
  const book=await bitwiseBook();
  try {
    const {sheets,version}=book.readCells({ranges:[]});
    const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"G1:G"+inputs.length}};
    const formulas=inputs.map(([name,args],i)=>[plan(name,args,"G"+(i+1)).formula]);
    assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas}]}).ok);
    const read=()=>book.readCells({ranges:[target]}).ranges[0].cells.map(([c])=>c.value.value);
    await check(book,read);
  } finally {book.dispose();}
}

test("XLSX-671~673 8진수 자릿수와 30비트 부호",async()=>{
  await withResults([["OCT2BIN","D5,E6"],["OCT2DEC","D5"],["OCT2HEX","D5,E5"]],(book,read)=>{
    assert.deepEqual(read(),["00001111",15,"000F"]);
    book.editCell(0,4,3,"7777777777");
    assert.deepEqual(read(),["1111111111",-1,"FFFFFFFFFF"]);
    book.editCell(0,4,3,"8");
    assert.deepEqual(read(),["#NUM!","#NUM!","#NUM!"]);
  });
});

test("XLSX-674~676 논리값과 32비트를 넘는 정수의 비트 연산",async()=>{
  await withResults(["BITAND","BITOR","BITXOR"].map(n=>[n,"A5,B5"]),(book,read)=>{
    assert.deepEqual(read(),[8,14,6]);
    book.editCell(0,4,0,"281474976710655");
    assert.deepEqual(read(),[10,281474976710655,281474976710645]);
    book.editCell(0,4,1,"=TRUE()");
    assert.deepEqual(read(),[1,281474976710655,281474976710654]);
    book.editCell(0,4,0,"281474976710656");
    assert.deepEqual(read(),["#NUM!","#NUM!","#NUM!"]);
  });
});

test("XLSX-677~678 48비트 상한과 이동량 절삭, 음수의 역방향 이동",async()=>{
  await withResults([["BITLSHIFT","B6,C6"],["BITRSHIFT","B6,C6"]],(book,read)=>{
    assert.deepEqual(read(),[140737488355328,0]);
    for (const [count,left,right] of [[48,"#NUM!",0],[-48,0,"#NUM!"],[49,0,0],[53.9,0,0],
      [54,"#NUM!","#NUM!"],[-2.9,0,4],[1.9,2,0]]) {
      book.editCell(0,5,2,String(count));
      assert.deepEqual(read(),[left,right]);
    }
    book.editCell(0,5,1,"0");
    book.editCell(0,5,2,"54");
    assert.deepEqual(read(),[0,0]);
  });
});

test("XLSX-679~680 비교 기준 생략과 두 번째 인수 오류",async()=>{
  await withResults([["DELTA","A5"],["GESTEP","A5"],["DELTA","C2,D3"],["GESTEP","D3,C2"]],(book,read)=>{
    assert.deepEqual(read(),[0,1,"#DIV/0!","#VALUE!"]);
    book.editCell(0,4,0,"0");
    assert.deepEqual(read(),[1,1,"#DIV/0!","#VALUE!"]);
  });
});

test("XLSX-671~680 기존 내용 보호, 8진수 참조와 재열기",async()=>{
  const book=await bitwiseBook();
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    const selection={sheetId,cells:{anchor:{row:0,col:2}}};
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    const insert=(dest,replace)=>insertMath(api,dest,entry("OCT2BIN"),"D5,E6",replace);
    const dest=()=>readDestination(api,selection);
    const stale=await dest();
    await assert.rejects(insert(stale,false),/확인/);
    book.editCell(0,4,3,"52");
    await assert.rejects(insert(stale,true),/변경/);
    await insert(await dest(),true);
    assert.equal((await dest()).cell.value.value,"00101010");
    const reopened=openWorkbook(book.save());
    try {
      reopened.editCell(0,4,3,"377");
      const result=await readDestination({readCells:p=>reopened.readCells(p)},selection);
      assert.equal(result.cell.value.value,"11111111");
    } finally {reopened.dispose();}
  } finally {book.dispose();}
});
