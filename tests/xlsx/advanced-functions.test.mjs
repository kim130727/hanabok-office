import {test} from "node:test";
import assert from "node:assert/strict";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {advancedWorkbook,advancedBook,cases} from "../../verification/office-oracle/xlsx-advanced-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {advancedFunctions,mathPlan,insertMath,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>advancedFunctions.find(e=>e.name===name);
const plan=(name,args,address="G1")=>mathPlan(entry(name),args,address);
const formula=(name,args)=>plan(name,args).formula;

const close=(actual,expected)=>assert.ok(typeof actual==="number"&&Math.abs(actual-expected)<=1e-12*Math.max(1,Math.abs(expected)),actual+" vs "+expected);

test("XLSX-651~660 함수 ID, 표준 날짜와 선택 인수",()=>{
  assert.equal(advancedFunctions.length,10);
  for (const [i,e] of advancedFunctions.entries()) {
    assert.equal(e.id,"xlsx."+(651+i));
    const p=plan(e.name,e.example);
    assert.ok(p.formula.includes(e.name+"("));
    assert.equal(p.range,"G1");
    assert.deepEqual(p.formulas,[[p.formula]]);
  }
  assert.equal(formula("TBILLPRICE",'"2024-02-29", $b$6, 5%'),"TBILLPRICE(DATE(2024,2,29),$B$6,5%)");
  assert.match(formula("AMORLINC",'1000,"2024-04-01","2024-12-31",100,0,20%'),/DATE\(2024,4,1\),DATE\(2024,12,31\)/);
});

test("XLSX-651~660 잘못된 날짜, 이율 위치, 범위와 순환 참조 차단",()=>{
  for (const e of advancedFunctions) {
    const args=e.example.split(",");
    assert.throws(()=>plan(e.name,args.slice(0,e.required-1).join(",")));
    assert.throws(()=>plan(e.name,e.example+",0,0,0"));
    for (const bad of ["Other!A1","$G$1","XFE1","SUM(A1)","A1:XFD1048576","1E999","1234567890123456",
      '"2023-02-29"','"2024-13-01"','"2024-02-31"','"1899-12-31"','"2024-02-29"&A5','"1900-02-29"'])
      assert.throws(()=>plan(e.name,[bad,...args.slice(1)].join(",")),e.name+" "+bad);
  }
  for (const [name,args] of [
    ["ODDFPRICE","A5,B5,C5,A8,5%,4%,100,2%"],["ODDLYIELD","A5,B5,C5,5%,98%,100,2"],
    ["AMORDEGRC",'1000,"2023-02-29",B5,100,1,20%'],["TBILLYIELD","A5,B5,98%"],
    ["DISC","A5,B5,102,100,A1:A2"],["IRR","A1:A4097"],["IRR","F1:H1"],["IRR","A1:A2,10%%"]
  ]) assert.throws(()=>plan(name,args),name+" "+args);
});

test("XLSX-651~660 한국어 Excel 실측 912건과 수식 저장 및 재열기",async()=>{
  const {bytes,before,after}=await advancedWorkbook();
  assert.equal(cases.length,912);
  assert.equal(cases.filter(c=>c.wasm!=null).length,69);
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const {name} of advancedFunctions) assert.ok(xml.includes(name+"("),name);
  for (const [i,c] of cases.entries()) for (const row of [before[i],after[i]]) {
    assert.equal(row.original,c.formula);
    assert.equal(row.formula,c.gallery);
    if (typeof c.excel==="number") {
      assert.equal(typeof row.result,"number",c.formula);
      if (c.wasm!=null) {
        assert.match(c.formula,/^(ODDFYIELD|IRR)\(/);
        const bound=c.formula.startsWith("IRR(")?1e-12:1e-10;
        assert.ok(Math.abs(row.result-c.excel)<bound,c.formula);
      }
      const expected=c.wasm??c.excel;
      assert.ok(Math.abs(row.result-expected)<=1e-12*Math.abs(expected),c.formula);
    } else assert.equal(row.result,c.excel,c.formula);
  }
});

async function withResults(inputs,check) {
  const book=await advancedBook();
  try {
    const {sheets,version}=book.readCells({ranges:[]});
    const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"G1:G"+inputs.length}};
    const formulas=inputs.map(([name,args],i)=>[plan(name,args,"G"+(i+1)).formula]);
    assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas}]}).ok);
    const read=()=>book.readCells({ranges:[target]}).ranges[0].cells.map(([c])=>c.value.value);
    await check(book,read);
  } finally {book.dispose();}
}

test("XLSX-651~652 단기 국채 가격과 연 수익률, 만기 변경",async()=>{
  await withResults([["TBILLPRICE","A5,B5,D5"],["TBILLYIELD","A5,B5,G1"]],(book,read)=>{
    close(read()[0],96.18055555555556);
    close(read()[1],0.05*100/read()[0]);
    book.editCell(0,4,1,"45383");
    assert.deepEqual(read(),["#NUM!","#NUM!"]);
  });
});

test("XLSX-653~656 첫 이표와 마지막 이표의 가격으로 수익률 역산",async()=>{
  await withResults([["ODDFPRICE","A5,B5,A6,A8,D5,E5,E6,E7,D8"],["ODDFYIELD","A5,B5,A6,A8,D5,G1,E6,E7,D8"],
    ["ODDLPRICE","A5,A8,A6,D5,E5,E6,E7,D8"],["ODDLYIELD","A5,A8,A6,D5,G3,E6,E7,D8"]],(book,read)=>{
    for (let basis=0;basis<=4;basis++) {
      book.editCell(0,7,3,String(basis));
      const [first,yieldFirst,last,yieldLast]=read();
      assert.ok(first>100&&last>100);
      close(yieldFirst,0.04);close(yieldLast,0.04);
    }
    book.editCell(0,5,0,"45474");
    assert.deepEqual(read(),["#NUM!","#NUM!","#NUM!","#NUM!"]);
  });
});

test("XLSX-657~658 첫 결산과 마지막 두 기간의 상각액",async()=>{
  await withResults(["AMORDEGRC","AMORLINC"].map(n=>[n,"D7,A5,B9,E6,D8,E11,0"]),(book,read)=>{
    for (const [period,accelerated,linear] of [[0,300,150],[1,280,200],[3,126,200],[4,126,150],[5,0,0]]) {
      book.editCell(0,7,3,String(period));
      close(read()[0],accelerated);close(read()[1],linear);
    }
  });
});

test("XLSX-659~660 음수 할인율과 복수 내부수익률, 기존 값 보호 및 재열기",async()=>{
  await withResults([["DISC","A5,B5,E6,D6,0"]],(book,read)=>{
    close(read()[0],(1-100/98)/0.75);
    book.editCell(0,5,3,"102");
    assert.ok(read()[0]>0);
  });
  const book=await advancedBook();
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    const selection={sheetId,cells:{anchor:{row:0,col:2}}};
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    const insert=(dest,replace)=>insertMath(api,dest,entry("IRR"),"A10:A12,E10",replace);
    const dest=()=>readDestination(api,selection);
    const stale=await dest();
    await assert.rejects(insert(stale,false),/확인/);
    book.editCell(0,9,4,"0.2");
    await assert.rejects(insert(stale,true),/변경/);
    await insert(await dest(),true);
    close((await dest()).cell.value.value,0.2);
    const reopened=openWorkbook(book.save());
    try {
      reopened.editCell(0,9,4,"0.1");
      const cell=await readDestination({readCells:p=>reopened.readCells(p)},selection);
      close(cell.cell.value.value,0.1);
    } finally {reopened.dispose();}
  } finally {book.dispose();}
});
