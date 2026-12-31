import {test} from "node:test";
import assert from "node:assert/strict";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {databaseWorkbook,databaseBook,cases} from "../../verification/office-oracle/xlsx-database-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {databaseFunctions,mathPlan,insertMath,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>databaseFunctions.find(e=>e.name===name);
const plan=(name,args,address="G1")=>mathPlan(entry(name),args,address);
const formula=(name,args)=>plan(name,args).formula;

test("XLSX-711~720 함수 ID, 필드 이름과 참조",()=>{
  assert.equal(databaseFunctions.length,10);
  for (const [i,e] of databaseFunctions.entries()) {
    assert.equal(e.id,"xlsx."+(711+i));
    const p=plan(e.name,e.example);
    assert.ok(p.formula.includes(e.name+"("));
    assert.equal(p.range,"G1");
    assert.deepEqual(p.formulas,[[p.formula]]);
  }
  assert.equal(formula("DSUM",'$a$5:e11, "Net, ""USD""", a14:b16'),'DSUM($A$5:E11,"Net, ""USD""",A14:B16)');
  assert.equal(formula("DCOUNT",'a5:e11, , a14:a15'),'DCOUNT(A5:E11,,A14:A15)');
  assert.equal(formula("DCOUNTA",'a5:e11, $c5, a14:a15'),'DCOUNTA(A5:E11,$C5,A14:A15)');
});

test("XLSX-711~720 잘못된 인수, 범위와 순환 참조 차단",()=>{
  for (const {name} of databaseFunctions) {
    for (const bad of ["A1:B4,1","A1:B4,1,E1:E2,2","A1:B1,1,E1:E2","A1:B4,1,E1",
      "A1:XFD1048576,1,E1:E2","A1:B4,1,Other!E1:E2","A1:B4,1,XFE1:XFE2","B4:A1,1,E1:E2",
      "A1:H2,1,E1:E2","A1:B4,1,$F$1:H2","A1:B4,$G$1,E1:E2"])
      assert.throws(()=>plan(name,bad),name+" "+bad);
    for (const bad of ["Other!A1","SUM(A1)","A1:B1","-1","1.5",'""','"a"&A5','"m","s")','""+1','"a','"'+"a".repeat(256)+'"'])
      assert.throws(()=>plan(name,"A1:B4,"+bad+",E1:E2"),name+" "+bad);
    if (!name.startsWith("DCOUNT")) assert.throws(()=>plan(name,"A1:B4,,E1:E2"));
  }
});

test("XLSX-711~720 한국어 Excel 실측 1212건과 수식 저장 및 재열기",async()=>{
  const {bytes,before,after}=await databaseWorkbook();
  assert.equal(cases.length,1212);
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const {name} of databaseFunctions) assert.ok(xml.includes(name+"("),name);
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
  const book=await databaseBook();
  try {
    const {sheets,version}=book.readCells({ranges:[]});
    const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"G1:G"+inputs.length}};
    const formulas=inputs.map(([name,args],i)=>[plan(name,args,"G"+(i+1)).formula]);
    assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas}]}).ok);
    const read=()=>book.readCells({ranges:[target]}).ranges[0].cells.map(([c])=>c.value.value);
    await check(book,read);
  } finally {book.dispose();}
}

test("XLSX-711~714 조건 행과 열, 숫자 및 공백을 구분해 재계산",async()=>{
  await withResults([["DSUM","A5:E11,4,A14:B15"],["DSUM","A5:E11,4,A14:B16"],
    ["DCOUNT","A5:E11,3,A19:A20"],["DCOUNTA","A5:E11,3,A19:A20"],
    ["DCOUNT","A5:E11,,A19:A20"],["DCOUNTA","A5:E11,,A19:A20"]],(book,read)=>{
    assert.deepEqual(read(),[-50,150,4,5,6,6]);
    book.editCell(0,14,1,">=2");
    assert.deepEqual(read(),[50,250,4,5,6,6]);
    book.editCell(0,9,2,"7");
    assert.deepEqual(read(),[50,550,5,6,6,6]);
  });
});

test("XLSX-715 빈 필드를 제외한 단일 값, 중복과 일치 없음",async()=>{
  await withResults(["5",'"비고"',"$E$5"].map(f=>["DGET","A5:E11,"+f+",A14:B15"]),(book,read)=>{
    const check=v=>assert.deepEqual(read(),[v,v,v]);
    check("a");
    book.editCell(0,7,4,"추가");
    check("#NUM!");
    book.editCell(0,8,4,"");
    check("추가");
    book.editCell(0,7,4,"");
    check("#VALUE!");
    book.editCell(0,7,4,"0");
    check(0);
  });
});

test("XLSX-711~720 기존 내용 보호, 조건 변경과 재열기",async()=>{
  const book=await databaseBook();
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    const selection={sheetId,cells:{anchor:{row:0,col:2}}};
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    const insert=(dest,replace)=>insertMath(api,dest,entry("DSUM"),"A5:E11,4,A14:A15",replace);
    const dest=()=>readDestination(api,selection);
    const stale=await dest();
    await assert.rejects(insert(stale,false),/확인/);
    book.editCell(0,14,0,"부산");
    await assert.rejects(insert(stale,true),/변경/);
    await insert(await dest(),true);
    assert.equal((await dest()).cell.value.value,500);
    const reopened=openWorkbook(book.save());
    try {
      reopened.editCell(0,14,0,"서울");
      const result=await readDestination({readCells:p=>reopened.readCells(p)},selection);
      assert.equal(result.cell.value.value,50);
    } finally {reopened.dispose();}
  } finally {book.dispose();}
});
