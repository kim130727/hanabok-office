import {test} from "node:test";
import assert from "node:assert/strict";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {discountWorkbook,discountBook,cases} from "../../verification/office-oracle/xlsx-discount-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {discountFunctions,mathPlan,insertMath,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>discountFunctions.find(e=>e.name===name);
const plan=(name,args,address="G1")=>mathPlan(entry(name),args,address);
const formula=(name,args)=>plan(name,args).formula;

const close=(actual,expected)=>assert.ok(typeof actual==="number"&&Math.abs(actual-expected)<=1e-12*Math.max(1,Math.abs(expected)),actual+" vs "+expected);

test("XLSX-621~630 함수 ID, 입력 예시와 선택 인수",()=>{
  assert.equal(discountFunctions.length,10);
  for (const [i,e] of discountFunctions.entries()) {
    assert.equal(e.id,"xlsx."+(621+i));
    const p=plan(e.name,e.example);
    assert.ok(p.formula.includes(e.name+"("));
    assert.equal(p.range,"G1");
    assert.deepEqual(p.formulas,[[p.formula]]);
  }
  assert.match(formula("XNPV","8%, $a$1:a4096, b1:b4096"),/XNPV\(8%,\$A\$1:A4096,B1:B4096\)/);
  assert.equal(formula("MIRR","a1:a4, 5%, 8%"),"MIRR(A1:A4,5%,8%)");
  assert.equal(formula("VDB","A15,B15,C15,0,2,,true"),formula("VDB","A15,B15,C15,0,2,0,TRUE"));
});

test("XLSX-621~630 인수 누락, 외부 주소, 순환 참조와 부적절한 이율 차단",()=>{
  for (const e of discountFunctions) {
    const args=e.example.split(",");
    assert.throws(()=>plan(e.name,args.slice(0,e.required-1).join(",")));
    assert.throws(()=>plan(e.name,e.example+",0,0,0"));
    for (const bad of ["Other!A1","$G$1","XFE1","SUM(A1)","1E999","1234567890123456"])
      assert.throws(()=>plan(e.name,[bad,...args.slice(1)].join(",")));
  }
  for (const [name,args] of [
    ["XNPV","5%,A1:A4097,B1:B4097"],["XNPV","A1:A2,B5:B9,C5:C9"],["XNPV","5%,A1:A3,F1:H1"],
    ["XIRR","1,2"],["XIRR","A1:A3,B1:B3,10%%"],["MIRR","A1:A3,,10%"],["MIRR","A1:A3,10%,G1"],
    ["SLN","1200,200,5%"],["SYD","1200,200,5,A1:A2"],["DB","1200,200,5,1,"],
    ["DDB","1200,200,5,1,TRUE"],["VDB","1200,200,5,0,1,2,FALSE()"],["DOLLARFR","1.125,16%"]
  ]) assert.throws(()=>plan(name,args),name+" "+args);
});

test("XLSX-621~630 한국어 Excel 실측 939건, XIRR 차이와 저장 전후 결과",async()=>{
  const {bytes,before,after}=await discountWorkbook();
  assert.equal(cases.length,939);
  assert.equal(cases.filter(c=>c.wasm!==undefined).length,31);
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const {name} of discountFunctions) assert.ok(xml.includes(name+"("),name);
  for (const [i,c] of cases.entries()) {
    if (c.wasm!==undefined) {
      assert.match(c.formula,/^XIRR\(/);
      if (typeof c.excel==="number") assert.ok(Math.abs(c.excel-c.wasm)<2e-8);
      else {
        assert.equal(c.formula,"XIRR(A5:A7,B1:B3)");
        assert.equal(c.excel,"#NUM!");
        assert.ok(c.wasm>1e40);
      }
    }
    const expected=c.wasm??c.excel;
    for (const row of [before[i],after[i]]) {
      assert.equal(row.original,c.formula);
      assert.equal(row.formula,c.gallery);
      if (typeof expected==="number") {
        assert.equal(typeof row.result,"number",c.formula);
        assert.ok(Math.abs(row.result-expected)<=1e-12*Math.abs(expected),c.formula);
      } else assert.equal(row.result,expected,c.formula);
    }
  }
});

async function withResults(inputs,check) {
  const book=await discountBook();
  try {
    const {sheets,version}=book.readCells({ranges:[]});
    const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"G1:G"+inputs.length}};
    const formulas=inputs.map(([name,args],i)=>[plan(name,args,"G"+(i+1)).formula]);
    assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas}]}).ok);
    const read=()=>book.readCells({ranges:[target]}).ranges[0].cells.map(([c])=>c.value.value);
    await check(book,read);
  } finally {book.dispose();}
}

test("XLSX-621~623 기준일과 할인율 수정, 양수·음수 현금흐름 및 오류 재계산",async()=>{
  await withResults([["XNPV","E5,A5:A6,B5:B6"],["XIRR","A5:A6,B5:B6"],["MIRR","A5:A6,5%,8%"]],
    (book,read)=>{
      const [npv,irr,mirr]=read();
      close(npv,0);close(irr,0.1);close(mirr,0.1);
      book.editCell(0,4,4,"0");
      assert.equal(read()[0],"#NUM!");
      book.editCell(0,4,4,"0.05");
      close(read()[0],-1000+1100/1.05);
      book.editCell(0,5,1,"43999");
      assert.deepEqual(read().slice(0,2),["#NUM!","#NUM!"]);
      book.editCell(0,5,1,"44365");
      book.editCell(0,5,0,"-1100");
      assert.deepEqual(read().slice(1),["#NUM!","#DIV/0!"]);
    });
});

test("XLSX-624~628 감가상각 기간, 배수와 잔존 가치 변경",async()=>{
  await withResults([["SLN","A15,B15,C15"],["SYD","A15,B15,C15,1"],["DB","A15,B15,C15,1,E15"],
    ["DDB","A15,B15,C15,1"],["VDB","A15,B15,C15,0.5,2.5,E11,FALSE"],["VDB","A15,B15,C15,0,2,,TRUE"]],
    (book,read)=>{
      const [sln,syd,db,ddb,vdb,zero]=read();
      close(sln,200);close(syd,1000/3);close(db,180.6);close(ddb,480);close(vdb,614.4);close(zero,0);
      book.editCell(0,10,4,"0");
      close(read()[4],400);
      book.editCell(0,14,1,"1440");
      close(read()[2],-22.2);
      close(read()[4],-240);
      book.editCell(0,14,1,"-1");
      assert.equal(read()[1],"#NUM!");
    });
});

test("XLSX-629~630 분수 가격 역변환, 기존 셀 보호와 재열기",async()=>{
  const book=await discountBook();
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    const selection={sheetId,cells:{anchor:{row:0,col:2}}};
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    const insert=(dest,replace)=>insertMath(api,dest,entry("DOLLARDE"),"A16,B16",replace);
    const dest=()=>readDestination(api,selection);
    const stale=await dest();
    await assert.rejects(insert(stale,false),/확인/);
    book.editCell(0,15,0,"-1.02");
    await assert.rejects(insert(stale,true),/변경/);
    await insert(await dest(),true);
    close((await dest()).cell.value.value,-1.125);
    const reopened=openWorkbook(book.save());
    try {
      const read=()=>readDestination({readCells:p=>reopened.readCells(p)},selection);
      close((await read()).cell.value.value,-1.125);
      reopened.editCell(0,15,1,"0");
      assert.equal((await read()).cell.value.value,"#DIV/0!");
    } finally {reopened.dispose();}
  } finally {book.dispose();}
  await withResults([["DOLLARDE","A16,B16"],["DOLLARFR","G1,B16"]],(_,read)=>close(read()[1],1.02));
});
