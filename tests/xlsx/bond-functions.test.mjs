import {test} from "node:test";
import assert from "node:assert/strict";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {bondWorkbook,bondBook,cases} from "../../verification/office-oracle/xlsx-bond-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {bondFunctions,mathPlan,insertMath,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>bondFunctions.find(e=>e.name===name);
const plan=(name,args,address="G1")=>mathPlan(entry(name),args,address);
const formula=(name,args)=>plan(name,args).formula;

const close=(actual,expected)=>assert.ok(typeof actual==="number"&&Math.abs(actual-expected)<=1e-12*Math.max(1,Math.abs(expected)),actual+" vs "+expected);

test("XLSX-631~640 함수 ID, 표준 날짜와 선택 인수",()=>{
  assert.equal(bondFunctions.length,10);
  for (const [i,e] of bondFunctions.entries()) {
    assert.equal(e.id,"xlsx."+(631+i));
    const p=plan(e.name,e.example);
    assert.ok(p.formula.includes(e.name+"("));
    assert.equal(p.range,"G1");
    assert.deepEqual(p.formulas,[[p.formula]]);
  }
  assert.equal(formula("PRICEDISC",'"2024-02-29", $b$6, 5%, 100, 2'),"PRICEDISC(DATE(2024,2,29),$B$6,5%,100,2)");
  assert.equal(formula("ACCRINTM","A5,B5,5%"),formula("ACCRINTM","A5,B5,5%,1000"));
  assert.equal(formula("ACCRINTM","A5,B5,5%,,1"),formula("ACCRINTM","A5,B5,5%,1000,1"));
  assert.equal(formula("ACCRINT","C5,A8,A5,5%,,2,,false"),formula("ACCRINT","C5,A8,A5,5%,1000,2,0,FALSE"));
});

test("XLSX-631~640 잘못된 날짜, 이율 위치, 범위와 순환 참조 차단",()=>{
  for (const e of bondFunctions) {
    const args=e.example.split(",");
    assert.throws(()=>plan(e.name,args.slice(0,e.required-1).join(",")));
    assert.throws(()=>plan(e.name,e.example+",0,0,0"));
    for (const bad of ["Other!A1","$G$1","XFE1","SUM(A1)","A1:A2","1E999","1234567890123456",
      '"2023-02-29"','"2024-13-01"','"2024-02-31"','"1899-12-31"','"2024-02-29"&A5','"1900-02-29"'])
      assert.throws(()=>plan(e.name,[bad,...args.slice(1)].join(",")),e.name+" "+bad);
  }
  for (const [name,args] of [
    ["ACCRINT","A5,B5,C5,5%,1000,,1"],["ACCRINT","A5,B5,C5,5%,1000,2,0,G1"],
    ["DISC","A5,B5,5%,100"],["PRICEDISC","A5,B5,5%%,100"],["RECEIVED","A5,B5,100,5%,TRUE"],
    ["PRICE","A5,B5,5%,4%,100,2%"],["YIELDMAT","A5,B5,C5,5%,D5:D6"]
  ]) assert.throws(()=>plan(name,args),name+" "+args);
});

test("XLSX-631~640 한국어 Excel 실측 948건과 수식 저장 및 재열기",async()=>{
  const {bytes,before,after}=await bondWorkbook();
  assert.equal(cases.length,948);
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const {name} of bondFunctions) assert.ok(xml.includes(name+"("),name);
  for (const [i,c] of cases.entries()) for (const row of [before[i],after[i]]) {
    assert.equal(row.original,c.formula);
    assert.equal(row.formula,c.gallery);
    if (typeof c.excel==="number") {
      assert.equal(typeof row.result,"number",c.formula);
      assert.ok(Math.abs(row.result-c.excel)<=1e-12*Math.abs(c.excel),c.formula);
    } else assert.equal(row.result,c.excel,c.formula);
  }
});

async function withResults(inputs,check) {
  const book=await bondBook();
  try {
    const {sheets,version}=book.readCells({ranges:[]});
    const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"G1:G"+inputs.length}};
    const formulas=inputs.map(([name,args],i)=>[plan(name,args,"G"+(i+1)).formula]);
    assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas}]}).ok);
    const read=()=>book.readCells({ranges:[target]}).ranges[0].cells.map(([c])=>c.value.value);
    await check(book,read);
  } finally {book.dispose();}
}

test("XLSX-631~632 첫 이자일 전후와 결제일 수정, 생략한 액면가",async()=>{
  await withResults([["ACCRINT","C5,A8,A5,D5,,2,1"],["ACCRINTM","C5,A5,D5"],["ACCRINTM",'"2024-01-01","2024-07-01",5%']],
    (book,read)=>{
      close(read()[0],12.5);close(read()[1],12.5);close(read()[2],25);
      book.editCell(0,4,0,"45566");
      close(read()[0],25*(1+92/182));close(read()[1],37.5);
      book.editCell(0,4,0,"45292");
      assert.equal(read()[0],"#NUM!");
      close(read()[1],0);
    });
});

test("XLSX-633~639 월말 기준 변경, 할인율과 가격 및 만기 수익률 역산",async()=>{
  await withResults([["DISC","A6,B6,D6,E6,D8"],["PRICEDISC","A6,B6,G1,E6,D8"],
    ["PRICEMAT","A6,B6,C6,D5,E5,D8"],["YIELDMAT","A6,B6,C6,D5,G3,D8"],
    ["INTRATE","A6,B6,D6,E6,D8"],["YIELDDISC","A6,B6,D6,E6,D8"],["RECEIVED","A6,B6,D6,G1,D8"]],
    (book,read)=>{
      for (const [basis,years] of [[0,181/360],[1,184/366],[2,184/360],[3,184/365],[4,181/360]]) {
        book.editCell(0,7,3,String(basis));
        const [discount,price,,yieldRate,interest,discountYield,received]=read();
        close(discount,0.02/years);close(price,98);close(yieldRate,0.04);
        close(interest,discountYield);close(received,100);
      }
      book.editCell(0,7,3,"5");
      assert.equal(read()[0],"#NUM!");
      book.editCell(0,7,3,"0");
      book.editCell(0,5,1,"45351");
      assert.equal(read()[0],"#NUM!");
    });
});

test("XLSX-640 마지막 이자 기간의 단리 할인, 기존 내용 보호와 재열기",async()=>{
  const book=await bondBook();
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    const selection={sheetId,cells:{anchor:{row:0,col:2}}};
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    const insert=(dest,replace)=>insertMath(api,dest,entry("PRICE"),"A5,B5,D5,E5,100,E7,2",replace);
    const dest=()=>readDestination(api,selection);
    const stale=await dest();
    await assert.rejects(insert(stale,false),/확인/);
    book.editCell(0,6,4,"1");
    await assert.rejects(insert(stale,true),/변경/);
    await insert(await dest(),true);
    close((await dest()).cell.value.value,105/(1+0.04*(1-91/360))-5*91/360);
    const reopened=openWorkbook(book.save());
    try {
      const read=()=>readDestination({readCells:p=>reopened.readCells(p)},selection);
      reopened.editCell(0,6,4,"2");
      close((await read()).cell.value.value,100.7228201182931);
      reopened.editCell(0,6,4,"3");
      assert.equal((await read()).cell.value.value,"#NUM!");
    } finally {reopened.dispose();}
  } finally {book.dispose();}
});
