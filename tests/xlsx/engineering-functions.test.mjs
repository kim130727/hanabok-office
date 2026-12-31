import {test} from "node:test";
import assert from "node:assert/strict";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {engineeringWorkbook,engineeringBook,cases} from "../../verification/office-oracle/xlsx-engineering-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {engineeringFunctions,mathPlan,insertMath,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>engineeringFunctions.find(e=>e.name===name);
const plan=(name,args,address="G1")=>mathPlan(entry(name),args,address);
const formula=(name,args)=>plan(name,args).formula;

const close=(actual,expected)=>assert.ok(typeof actual==="number"&&Math.abs(actual-expected)<=1e-12*Math.max(1,Math.abs(expected)),actual+" vs "+expected);

test("XLSX-661~670 함수 ID, 단위 대소문자와 선택 인수",()=>{
  assert.equal(engineeringFunctions.length,10);
  for (const [i,e] of engineeringFunctions.entries()) {
    assert.equal(e.id,"xlsx."+(661+i));
    const p=plan(e.name,e.example);
    assert.ok(p.formula.includes(e.name+"("));
    assert.equal(p.range,"G1");
    assert.deepEqual(p.formulas,[[p.formula]]);
  }
  assert.equal(formula("CONVERT",'2.5, "km", "m"'),'CONVERT(2.5,"km","m")');
  assert.equal(formula("HEX2BIN",'"aF", $b$6'),'HEX2BIN("aF",$B$6)');
  assert.equal(formula("BIN2DEC",'"000010"'),'BIN2DEC("000010")');
});

test("XLSX-661~670 잘못된 단위 표기, 범위와 순환 참조 차단",()=>{
  for (const e of engineeringFunctions) {
    const args=e.example.split(",");
    assert.throws(()=>plan(e.name,args.slice(0,e.required-1).join(",")));
    assert.throws(()=>plan(e.name,e.example+",0,0,0"));
    for (const bad of ["Other!A1","$G$1","XFE1","SUM(A1)","A1:XFD1048576","1E999","1234567890123456",
      '"a"&A5','"m","s")','""+1','"a','"'+"a".repeat(256)+'"'])
      assert.throws(()=>plan(e.name,[bad,...args.slice(1)].join(",")),e.name+" "+bad);
  }
  for (const [name,args] of [
    ["CONVERT",'1,km,"m"'],["CONVERT",'1,"m",G1'],["CONVERT",'1,"m",A1:A2'],
    ["HEX2DEC","FF"],["DEC2BIN","A1,4%"],["BIN2HEX",'"1010",'],["HEX2OCT",'"10",G1']
  ]) assert.throws(()=>plan(name,args),name+" "+args);
});

test("XLSX-661~670 한국어 Excel 실측 1396건과 수식 저장 및 재열기",async()=>{
  const {bytes,before,after}=await engineeringWorkbook();
  assert.equal(cases.length,1396);
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const {name} of engineeringFunctions) assert.ok(xml.includes(name+"("),name);
  for (const [i,c] of cases.entries()) for (const row of [before[i],after[i]]) {
    assert.equal(row.original,c.formula);
    assert.equal(row.formula,c.gallery);
    if (typeof c.excel==="number") {
      assert.equal(typeof row.result,"number",c.formula);
      const expected=c.excel;
      assert.ok(Math.abs(row.result-expected)<=1e-12*Math.abs(expected),c.formula);
    } else assert.equal(row.result,c.excel,c.formula);
  }
});

async function withResults(inputs,check) {
  const book=await engineeringBook();
  try {
    const {sheets,version}=book.readCells({ranges:[]});
    const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"G1:G"+inputs.length}};
    const formulas=inputs.map(([name,args],i)=>[plan(name,args,"G"+(i+1)).formula]);
    assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas}]}).ok);
    const read=()=>book.readCells({ranges:[target]}).ranges[0].cells.map(([c])=>c.value.value);
    await check(book,read);
  } finally {book.dispose();}
}

test("XLSX-661 단위 셀 변경으로 차원, 접두어와 온도를 다시 계산",async()=>{
  await withResults([["CONVERT","A5,B5,C5"]],(book,read)=>{
    // Replay the measurements through references so both conversion paths
    // must agree, including for unsupported units and different dimensions.
    let checked=0;
    for (const c of cases) {
      const match=/^CONVERT\(([-0-9.]+),"([^"]+)","([^"]+)"\)$/.exec(c.formula);
      if (!match) continue;
      match.slice(1).forEach((v,i)=>book.editCell(0,4,i,v));
      const [actual]=read();
      if (typeof c.excel==="number") close(actual,c.excel);
      else assert.equal(actual,c.excel,c.formula);
      checked++;
    }
    assert.equal(checked,428);
    for (const [value,from,to,expected] of [
      [1,"kWh","J",3600000],[1,"Mibyte","bit",8388608],[2,"cm^2","m2",0.0002],
      [1,"km/h","mph",0.6213711922373341],[1,"kPa","Pa",1000],[1,"pica","Pica",12],
      [32,"F","C",0],[0,"C","Rank",491.67],[1,"sg","g",14593.902937206363],
      [1,"m","s","#N/A"],[1,"KM","m","#N/A"],[1,"kft","ft","#N/A"],[1,"m|mi","m","#N/A"]
    ]) {
      book.editCell(0,4,0,String(value));
      book.editCell(0,4,1,from);
      book.editCell(0,4,2,to);
      if (typeof expected==="number") close(read()[0],expected);
      else assert.equal(read()[0],expected,from+" "+to);
    }
  });
});

test("XLSX-662~664 부호 비트와 입력 오류 전파",async()=>{
  await withResults([["BIN2DEC","D6"],["BIN2HEX","D6,E5"],["BIN2OCT","D6,E5"]],(book,read)=>{
    assert.deepEqual(read(),[10,"000A","0012"]);
    book.editCell(0,5,3,"1000000000");
    assert.deepEqual(read(),[-512,"FFFFFFFE00","7777777000"]);
    book.editCell(0,5,3,"102");
    assert.deepEqual(read(),["#NUM!","#NUM!","#NUM!"]);
  });
});

test("XLSX-665~667 결과 자릿수와 10진수 입력 범위",async()=>{
  await withResults(["DEC2BIN","DEC2HEX","DEC2OCT"].map(n=>[n,"A9,E8"]),(book,read)=>{
    assert.deepEqual(read(),["0111111111","00000001FF","0000000777"]);
    book.editCell(0,8,0,"512");
    assert.deepEqual(read(),["#NUM!","0000000200","0000001000"]);
    book.editCell(0,7,4,"2");
    assert.deepEqual(read(),["#NUM!","#NUM!","#NUM!"]);
    book.editCell(0,8,0,"-1");
    assert.deepEqual(read(),["1111111111","FFFFFFFFFF","7777777777"]);
  });
});

test("XLSX-668~670 기존 내용 보호, 16진수 참조와 재열기",async()=>{
  const book=await engineeringBook();
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    const selection={sheetId,cells:{anchor:{row:0,col:2}}};
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    const insert=(dest,replace)=>insertMath(api,dest,entry("HEX2BIN"),"D5,E6",replace);
    const dest=()=>readDestination(api,selection);
    const stale=await dest();
    await assert.rejects(insert(stale,false),/확인/);
    book.editCell(0,4,3,"2a");
    await assert.rejects(insert(stale,true),/변경/);
    await insert(await dest(),true);
    assert.equal((await dest()).cell.value.value,"00101010");
    const reopened=openWorkbook(book.save());
    try {
      reopened.editCell(0,4,3,"FF");
      const result=await readDestination({readCells:p=>reopened.readCells(p)},selection);
      assert.equal(result.cell.value.value,"11111111");
    } finally {reopened.dispose();}
  } finally {book.dispose();}
  await withResults([["HEX2DEC","D5"],["HEX2OCT","D5,E5"]],(book,read)=>{
    assert.deepEqual(read(),[255,"0377"]);
    book.editCell(0,4,3,"FFFFFFFFFF");
    assert.deepEqual(read(),[-1,"7777777777"]);
  });
});
