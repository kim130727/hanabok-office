import {test} from "node:test";
import assert from "node:assert/strict";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {couponWorkbook,couponBook,cases} from "../../verification/office-oracle/xlsx-coupon-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {couponFunctions,mathPlan,insertMath,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>couponFunctions.find(e=>e.name===name);
const plan=(name,args,address="G1")=>mathPlan(entry(name),args,address);
const formula=(name,args)=>plan(name,args).formula;

const close=(actual,expected)=>assert.ok(typeof actual==="number"&&Math.abs(actual-expected)<=1e-12*Math.max(1,Math.abs(expected)),actual+" vs "+expected);

test("XLSX-641~650 함수 ID, 표준 날짜와 선택 인수",()=>{
  assert.equal(couponFunctions.length,10);
  for (const [i,e] of couponFunctions.entries()) {
    assert.equal(e.id,"xlsx."+(641+i));
    const p=plan(e.name,e.example);
    assert.ok(p.formula.includes(e.name+"("));
    assert.equal(p.range,"G1");
    assert.deepEqual(p.formulas,[[p.formula]]);
  }
  assert.equal(formula("COUPNCD",'"2024-02-29", $b$6, 2'),"COUPNCD(DATE(2024,2,29),$B$6,2)");
  assert.equal(formula("COUPNUM","A5,B5,2,0"),"COUPNUM(A5,B5,2,0)");
});

test("XLSX-641~650 잘못된 날짜, 이율 위치, 범위와 순환 참조 차단",()=>{
  for (const e of couponFunctions) {
    const args=e.example.split(",");
    assert.throws(()=>plan(e.name,args.slice(0,e.required-1).join(",")));
    assert.throws(()=>plan(e.name,e.example+",0,0,0"));
    for (const bad of ["Other!A1","$G$1","XFE1","SUM(A1)","A1:A2","1E999","1234567890123456",
      '"2023-02-29"','"2024-13-01"','"2024-02-31"','"1899-12-31"','"2024-02-29"&A5','"1900-02-29"'])
      assert.throws(()=>plan(e.name,[bad,...args.slice(1)].join(",")),e.name+" "+bad);
  }
  for (const [name,args] of [
    ["COUPNUM","A5,B5,,1"],["YIELD","A5,B5,5%,98%,100,2"],
    ["DURATION","A5,B5,5%,4%,2%"],["MDURATION","A5,B5,5%,4%%,2"],
    ["COUPDAYS","A5,B5,2,TRUE"],["TBILLEQ","A5,B5,5%,"]
  ]) assert.throws(()=>plan(name,args),name+" "+args);
});

test("XLSX-641~650 한국어 Excel 실측 1315건과 수식 저장 및 재열기",async()=>{
  const {bytes,before,after}=await couponWorkbook();
  assert.equal(cases.length,1315);
  assert.equal(cases.filter(c=>c.wasm!=null).length,6);
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const {name} of couponFunctions) assert.ok(xml.includes(name+"("),name);
  for (const [i,c] of cases.entries()) for (const row of [before[i],after[i]]) {
    assert.equal(row.original,c.formula);
    assert.equal(row.formula,c.gallery);
    if (typeof c.excel==="number") {
      assert.equal(typeof row.result,"number",c.formula);
      if (c.wasm!=null) {
        assert.match(c.formula,/^YIELD\(/);
        assert.ok(Math.abs(row.result-c.excel)<3e-11,c.formula);
      }
      const expected=c.wasm??c.excel;
      assert.ok(Math.abs(row.result-expected)<=1e-12*Math.abs(expected),c.formula);
    } else assert.equal(row.result,c.excel,c.formula);
  }
});

async function withResults(inputs,check) {
  const book=await couponBook();
  try {
    const {sheets,version}=book.readCells({ranges:[]});
    const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"G1:G"+inputs.length}};
    const formulas=inputs.map(([name,args],i)=>[plan(name,args,"G"+(i+1)).formula]);
    assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas}]}).ok);
    const read=()=>book.readCells({ranges:[target]}).ranges[0].cells.map(([c])=>c.value.value);
    await check(book,read);
  } finally {book.dispose();}
}

test("XLSX-641~643 이표 기준과 현금 흐름의 재계산",async()=>{
  await withResults([["YIELD","A5,B5,D5,D6,E6,E7,D8"],["DURATION","A5,B5,D5,E5,E7,D8"],
    ["MDURATION","A5,B5,D5,E5,E7,D8"]],(book,read)=>{
      for (const [basis,expected] of [[1,0.07780070529371816],[2,0.07790261913269712],[3,0.07777569872019581]]) {
        book.editCell(0,7,3,String(basis));
        const [yieldRate,duration,modified]=read();
        close(yieldRate,expected);
        close(modified,duration/1.02);
      }
      book.editCell(0,6,4,"1");
      close(read()[0],0.07720247376443179);
      book.editCell(0,6,4,"3");
      assert.deepEqual(read(),["#NUM!","#NUM!","#NUM!"]);
    });
});

test("XLSX-644~649 월말의 경과 일수, 다음 지급일과 남은 횟수",async()=>{
  await withResults(couponFunctions.slice(3,9).map(e=>[e.name,"C6,A6,1,D8"]),(book,read)=>{
    assert.deepEqual(read(),[331,360,29,45351,1,44985]);
    book.editCell(0,7,3,"4");
    assert.deepEqual(read(),[332,360,29,45351,1,44985]);
    book.editCell(0,7,3,"1");
    assert.deepEqual(read(),[337,366,29,45351,1,44985]);
  });
});

test("XLSX-650 윤년 만기, 기존 내용 보호와 재열기",async()=>{
  const book=await couponBook();
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    const selection={sheetId,cells:{anchor:{row:0,col:2}}};
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    const insert=(dest,replace)=>insertMath(api,dest,entry("TBILLEQ"),"A7,B7,D5",replace);
    const dest=()=>readDestination(api,selection);
    const stale=await dest();
    await assert.rejects(insert(stale,false),/확인/);
    book.editCell(0,4,4,"0.06");
    await assert.rejects(insert(stale,true),/변경/);
    await insert(await dest(),true);
    close((await dest()).cell.value.value,0.05285727770682813);
    const reopened=openWorkbook(book.save());
    try {
      const read=()=>readDestination({readCells:p=>reopened.readCells(p)},selection);
      reopened.editCell(0,6,1,"45382");
      close((await read()).cell.value.value,365*0.05/(360-90*0.05));
      reopened.editCell(0,6,1,"45659");
      assert.equal((await read()).cell.value.value,"#NUM!");
    } finally {reopened.dispose();}
  } finally {book.dispose();}
});
