import {test} from "node:test";
import assert from "node:assert/strict";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {repaymentWorkbook,repaymentBook,cases} from "../../verification/office-oracle/xlsx-repayment-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {repaymentFunctions,mathPlan,insertMath,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>repaymentFunctions.find(e=>e.name===name);
const plan=(name,args,address="G1")=>mathPlan(entry(name),args,address);
const formula=(name,args)=>plan(name,args).formula;

const close=(actual,expected)=>assert.ok(typeof actual==="number"&&Math.abs(actual-expected)<=1e-12*Math.max(1,Math.abs(expected)),actual+" vs "+expected);

test("XLSX-611~620 함수 ID, 기간 이율과 선택 인수",()=>{
  assert.equal(repaymentFunctions.length,10);
  for (const [i,e] of repaymentFunctions.entries()) {
    assert.equal(e.id,"xlsx."+(611+i));
    const p=plan(e.name,e.example);
    assert.ok(p.formula.includes(e.name+"("));
    assert.equal(p.range,"G1");
    assert.deepEqual(p.formulas,[[p.formula]]);
  }
  assert.equal(formula("IPMT","12%/12, 1, 12, $d$5, , 1"),"IPMT(12%/12,1,12,$D$5,,1)");
  assert.equal(formula("PPMT","a5/12, b5, C5, D5, 0, true"),"PPMT(A5/12,B5,C5,D5,0,TRUE)");
  assert.equal(formula("FVSCHEDULE","1000, $a1:a4096"),"FVSCHEDULE(1000,$A1:A4096)");
});

test("XLSX-611~620 인수 누락·순환 참조·부적절한 범위와 수식 차단",()=>{
  for (const e of repaymentFunctions) {
    const args=e.example.split(",");
    assert.throws(()=>plan(e.name,args.slice(1).join(",")));
    assert.throws(()=>plan(e.name,e.example+",0,0,0"));
    for (const bad of ["Other!A1","$G$1","XFE1","SUM(A1)","1E999","1234567890123456","A1:A2"])
      assert.throws(()=>plan(e.name,[bad,...args.slice(1)].join(",")));
  }
  for (const [name,args] of [
    ["IPMT","1%,1,,1200"],["IPMT","12%/0,1,12,1200"],["PPMT","12%/12/2,1,12,1200"],
    ["IPMT","1%,1,12,1200,0,"],["PPMT","1%,1,12,1200,,"],["ISPMT","1%,1%,12,1200"],
    ["CUMPRINC","1%,12,1200,1,12,G1"],["CUMIPMT","1%,12,1200,1,12,1%"],
    ["FVSCHEDULE","1200,A1:A4097"],["FVSCHEDULE","1200,F1:H2"],["FVSCHEDULE","1200,A1:A3/12"],
    ["EFFECT","12%,12%"],["NOMINAL","5%%,2"],["RRI","1%,100,120"],["PDURATION","A1/2+3,100,120"]
  ]) assert.throws(()=>plan(name,args),name+" "+args);
});

test("XLSX-611~620 한국어 Excel 실측 600건과 원식·갤러리 수식의 저장 전후 대조",async()=>{
  const {bytes,before,after}=await repaymentWorkbook();
  assert.equal(cases.length,600);
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const {name} of repaymentFunctions) {
    const prefix=["PDURATION","RRI"].includes(name)?"_xlfn.":"";
    assert.ok(xml.includes("<f>"+prefix+name+"("),name);
  }
  for (const [i,c] of cases.entries()) for(const row of [before[i],after[i]]) {
    assert.equal(row.original,c.formula);
    assert.equal(row.formula,c.gallery);
    if (typeof c.excel==="number") {
      assert.equal(typeof row.result,"number",c.formula);
      assert.ok(Math.abs(row.result-c.excel)<=1e-12*Math.abs(c.excel),c.formula);
    } else assert.equal(row.result,c.excel,c.formula);
  }
});

test("XLSX-611~614 기초·기말 지급, 회차별 이자와 원금 합산, 참조 재계산",async()=>{
  const book=await repaymentBook();
  try {
    const {sheets,version}=book.readCells({ranges:[]});
    const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"G1:H13"}};
    const formulas=Array.from({length:12},(_,i)=>["IPMT","PPMT"].map(name=>formula(name,"A5,"+(i+1)+",C5,D5,0,E5")));
    formulas.push(["CUMIPMT","CUMPRINC"].map(name=>formula(name,"A5,C5,D5,1,12,E5")));
    assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas}]}).ok);
    for (const type of [0,1]) {
      book.editCell(0,4,4,String(type));
      const values=book.readCells({ranges:[target]}).ranges[0].cells.map(row=>row.map(c=>c.value.value));
      const total=values.pop();
      close(values[0][0],type?0:-12);
      close(total[1],-1200);
      for (const i of [0,1]) close(values.reduce((s,row)=>s+row[i],0),total[i]);
      for (const [interest,principal] of values) close(interest+principal,values[0][0]+values[0][1]);
    }
  } finally {book.dispose();}
});

test("XLSX-616~619 이율표 수정, 복리 이율 역변환, 목표 기간",async()=>{
  const book=await repaymentBook();
  try {
    const {sheets,version}=book.readCells({ranges:[]});
    const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"G1:G4"}};
    const formulas=[[formula("FVSCHEDULE","D5,A5:A8")],[formula("EFFECT","12%,12")],
      [plan("NOMINAL","G2,12","G3").formula],[plan("PDURATION","A5,D5,D6","G4").formula]];
    assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas}]}).ok);
    const values=()=>book.readCells({ranges:[target]}).ranges[0].cells.map(([c])=>c.value.value);
    close(values()[0],1200*1.01*1.02*0.99);
    close(values()[2],0.12);
    close(values()[3],Math.log(2)/Math.log(1.01));
    book.editCell(0,4,0,"0");
    close(values()[0],1200*1.02*0.99);
    assert.equal(values()[3],"#NUM!");
  } finally {book.dispose();}
});

test("XLSX-620 셀의 부호 변경, 기존 내용 보호와 재열기",async()=>{
  const book=await repaymentBook();
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    const selection={sheetId,cells:{anchor:{row:0,col:2}}};
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    const insert=(dest,replace)=>insertMath(api,dest,entry("RRI"),"1,D5,D6",replace);
    const dest=()=>readDestination(api,selection);
    const stale=await dest();
    await assert.rejects(insert(stale,false),/확인/);
    book.editCell(0,4,3,"-1200");
    await assert.rejects(insert(stale,true),/변경/);
    await insert(await dest(),true);
    assert.equal((await dest()).cell.value.value,"#NUM!");
    book.editCell(0,5,3,"-2400");
    close((await dest()).cell.value.value,1);
    const reopened=openWorkbook(book.save());
    try {
      const read=()=>readDestination({readCells:p=>reopened.readCells(p)},selection);
      close((await read()).cell.value.value,1);
      reopened.editCell(0,4,3,"2400");
      reopened.editCell(0,5,3,"1200");
      close((await read()).cell.value.value,-0.5);
    } finally {reopened.dispose();}
  } finally {book.dispose();}
});
