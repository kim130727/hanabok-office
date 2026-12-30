import {test} from "node:test";
import assert from "node:assert/strict";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {complexWorkbook,complexBook,cases} from "../../verification/office-oracle/xlsx-complex-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {complexFunctions,mathPlan,insertMath,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>complexFunctions.find(e=>e.name===name);
const plan=(name,args,address="G1")=>mathPlan(entry(name),args,address);
const formula=(name,args)=>plan(name,args).formula;

test("XLSX-681~690 함수 ID, 허수 단위와 선택 인수",()=>{
  assert.equal(complexFunctions.length,10);
  for (const [i,e] of complexFunctions.entries()) {
    assert.equal(e.id,"xlsx."+(681+i));
    const p=plan(e.name,e.example);
    assert.ok(p.formula.includes(e.name+"("));
    assert.equal(p.range,"G1");
    assert.deepEqual(p.formulas,[[p.formula]]);
  }
  assert.equal(formula("COMPLEX",'3, 4, "j"'),'COMPLEX(3,4,"j")');
  assert.equal(formula("IMREAL",'"3+4J"'),'IMREAL("3+4J")');
  assert.equal(formula("IMABS",'"3 + 4i"'),'IMABS("3+4i")');
  for (const n of ["IMSUM","IMPRODUCT"]) {
    assert.ok(formula(n,"$a$1:b2, 1").includes("$A$1:B2"));
    assert.ok(formula(n,Array(255).fill("1").join(",")));
  }
});

test("XLSX-681~690 잘못된 인수, 범위와 순환 참조 차단",()=>{
  for (const e of complexFunctions) {
    const args=e.example.split(",");
    assert.throws(()=>plan(e.name,args.slice(0,e.required-1).join(",")));
    assert.throws(()=>plan(e.name,Array(e.max+1).fill("0").join(",")));
    for (const bad of ["Other!A1","$G$1","XFE1","SUM(A1)","A1:XFD1048576","1E999","1234567890123456",
      '"a"&A5','"m","s")','""+1','"a','"'+"a".repeat(256)+'"'])
      assert.throws(()=>plan(e.name,[bad,...args.slice(1)].join(",")),e.name+" "+bad);
  }
  for (const [name,args] of [
    ["COMPLEX",'1,2,j'],["IMSUB","1,G1"],["IMABS","A1:A2"],["IMDIV","A1,1%"],
    ["IMSUM","H2:F1"],["IMPRODUCT","A1:A4096,B1"],["IMREAL","3+4i"],["IMSUM","1,"]
  ]) assert.throws(()=>plan(name,args),name+" "+args);
});

test("XLSX-681~690 한국어 Excel 실측 2827건과 수식 저장 및 재열기",async()=>{
  const {bytes,before,after}=await complexWorkbook();
  assert.equal(cases.length,2827);
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const {name} of complexFunctions) assert.ok(xml.includes(name+"("),name);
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
  const book=await complexBook();
  try {
    const {sheets,version}=book.readCells({ranges:[]});
    const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"G1:G"+inputs.length}};
    const formulas=inputs.map(([name,args],i)=>[plan(name,args,"G"+(i+1)).formula]);
    assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas}]}).ok);
    const read=()=>book.readCells({ranges:[target]}).ranges[0].cells.map(([c])=>c.value.value);
    await check(book,read);
  } finally {book.dispose();}
}

test("XLSX-681~686 단위와 부호, 실수부·허수부와 편각 재계산",async()=>{
  await withResults([["COMPLEX","D6,E6,E5"],["IMABS","A5"],["IMREAL","A5"],["IMAGINARY","A5"],
    ["IMARGUMENT","A5"],["IMCONJUGATE","A5"]],(book,read)=>{
    assert.deepEqual(read(),["3+4j",5,3,4,Math.atan2(4,3),"3-4i"]);
    book.editCell(0,4,0,"-j");
    book.editCell(0,5,4,"-1");
    assert.deepEqual(read(),["3-j",1,0,-1,-Math.PI/2,"j"]);
    book.editCell(0,4,4,"J");
    book.editCell(0,4,0,"0");
    assert.deepEqual(read(),["#VALUE!",0,0,0,"#DIV/0!","0"]);
  });
});

test("XLSX-687~690 사칙연산, 단위 혼용과 0으로 나누기",async()=>{
  await withResults(["IMSUM","IMSUB","IMPRODUCT","IMDIV"].map(n=>[n,"A5,B5"]),(book,read)=>{
    assert.deepEqual(read(),["4+2i","2+6i","11-2i","-1+2i"]);
    book.editCell(0,4,1,"1-2j");
    assert.deepEqual(read(),["#VALUE!","#NUM!","#VALUE!","#NUM!"]);
    book.editCell(0,4,1,"0");
    assert.deepEqual(read(),["3+4i","3+4i","0","#NUM!"]);
  });
});

test("XLSX-687·689 범위의 빈 셀, 빈 문자열, 공백이 있는 복소수",async()=>{
  await withResults([["IMSUM","A9:A11"],["IMPRODUCT","A9:A11"]],(book,read)=>{
    assert.deepEqual(read(),["5+i","0"]);
    book.editCell(0,10,0,"1 + 2i");
    assert.deepEqual(read(),["6+3i","-8+19i"]);
    book.editCell(0,10,0,'=""');
    assert.deepEqual(read(),["#NUM!","#NUM!"]);
    book.editCell(0,10,0,"1 2");
    assert.deepEqual(read(),["#NUM!","#NUM!"]);
  });
});

test("XLSX-681~690 기존 내용 보호, 복소수 참조와 재열기",async()=>{
  const book=await complexBook();
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    const selection={sheetId,cells:{anchor:{row:0,col:2}}};
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    const insert=(dest,replace)=>insertMath(api,dest,entry("IMCONJUGATE"),"A5",replace);
    const dest=()=>readDestination(api,selection);
    const stale=await dest();
    await assert.rejects(insert(stale,false),/확인/);
    book.editCell(0,4,0,"2+j");
    await assert.rejects(insert(stale,true),/변경/);
    await insert(await dest(),true);
    assert.equal((await dest()).cell.value.value,"2-j");
    const reopened=openWorkbook(book.save());
    try {
      reopened.editCell(0,4,0,"3 - 4i");
      const result=await readDestination({readCells:p=>reopened.readCells(p)},selection);
      assert.equal(result.cell.value.value,"3+4i");
    } finally {reopened.dispose();}
  } finally {book.dispose();}
});
