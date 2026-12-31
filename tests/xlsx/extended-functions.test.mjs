import {test} from "node:test";
import assert from "node:assert/strict";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {extendedWorkbook,cases} from "../../verification/office-oracle/xlsx-extended-cases.mjs";
import {databaseBook} from "../../verification/office-oracle/xlsx-database-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {extendedFunctions,mathPlan,insertMath,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>extendedFunctions.find(e=>e.name===name);
const plan=(name,args,address="G1")=>mathPlan(entry(name),args,address);
const formula=(name,args)=>plan(name,args).formula;

test("XLSX-721~730 함수 ID, 필드 이름과 참조",()=>{
  assert.equal(extendedFunctions.length,10);
  for (const [i,e] of extendedFunctions.entries()) {
    assert.equal(e.id,"xlsx."+(721+i));
    const p=plan(e.name,e.example);
    assert.ok(p.formula.includes(e.name+"("));
    assert.equal(p.range,"G1");
    assert.deepEqual(p.formulas,[[p.formula]]);
  }
  assert.equal(formula("DVAR",'$a$5:e11, "금액", a14:b16'),'DVAR($A$5:E11,"금액",A14:B16)');
  assert.equal(formula("VARPA","a1:c3,true,2"),"VARPA(A1:C3,TRUE,2)");
});

test("XLSX-721~730 잘못된 인수, 범위와 순환 참조 차단",()=>{
  for (const {name,arity} of extendedFunctions) {
    for (const bad of ["Other!A1","SUM(A1)","XFE1","$G1","1E999",'"a"&A5','""+1','"a',""])
      assert.throws(()=>plan(name,arity==="database"?"A1:B4,"+bad+",E1:E2":bad),name+" "+bad);
    if (arity==="one") assert.throws(()=>plan(name,"1,2"));
    if (arity==="one"||arity==="erf") assert.throws(()=>plan(name,"A1:A3"));
  }
  for (const args of ["1,2,3","1,","1,G1","1,A1:B1"]) assert.throws(()=>plan("ERF",args));
  assert.throws(()=>plan("DVAR","A1:H4,1,J1:J2"));
  assert.throws(()=>plan("DVARP","A1:B4,1,G1:H2"));
  assert.throws(()=>plan("VARPA","H2:A1"));
  assert.throws(()=>plan("VARPA",Array(256).fill(1).join(",")));
  assert.ok(plan("VARPA",Array(255).fill(1).join(",")));
});

test("XLSX-721~730 한국어 Excel 실측 1176건과 수식 저장 및 재열기",async()=>{
  const {bytes,before,after}=await extendedWorkbook();
  assert.equal(cases.length,1176);
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const {name} of extendedFunctions) assert.ok(xml.includes(name+"("),name);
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

test("XLSX-721~722 표본과 모집단 크기별 분산 재계산",async()=>{
  await withResults(["DVAR","DVARP"].map(name=>[name,"A5:E11,3,A14:A15"]),(book,read)=>{
    assert.deepEqual(read(),[13/3,26/9]);
    book.editCell(0,14,0,"부산");
    assert.deepEqual(read(),["#DIV/0!",0]);
    book.editCell(0,14,0,"대구");
    assert.deepEqual(read(),["#DIV/0!","#DIV/0!"]);
  });
});

test("XLSX-723~726 상한 생략, 역구간과 논리값 구분",async()=>{
  const inputs=["ERF","ERF.PRECISE","ERFC","ERFC.PRECISE"].map(n=>[n,"C3"]);
  await withResults([...inputs,["ERF","1,C3"]],(book,read)=>{
    assert.deepEqual(read(),Array(5).fill("#VALUE!"));
    book.editCell(0,2,2,"0");
    assert.deepEqual(read().slice(0,4),[0,0,1,1]);
    assert.ok(Math.abs(read()[4]+0.842700792949715)<1e-12);
    book.editCell(0,2,2,"=1/0");
    assert.deepEqual(read(),Array(5).fill("#DIV/0!"));
  });
});

test("XLSX-727~729 피셔 변환의 경계와 0 부근, 확률 밀도",async()=>{
  const names=["FISHER","FISHERINV","PHI"];
  await withResults(names.map(n=>[n,"A1"]),(book,read)=>{
    for (const x of ["-1","-0.999999999999999","-0.000001","0","0.000000000001","0.5","1","1000"]) {
      book.editCell(0,0,0,x);
      const values=read();
      names.forEach((name,i)=>{
        const {excel}=cases.find(c=>c.formula===name+"("+x+")");
        if (typeof excel==="number") assert.ok(Math.abs(values[i]-excel)<=1e-12*Math.abs(excel),name+" "+x);
        else assert.equal(values[i],excel);
      });
    }
  });
});

test("XLSX-730 참조 범위의 논리값과 텍스트, 빈 셀과 오류 전파",async()=>{
  await withResults([["VARPA","C1:C4"]],(book,read)=>{
    assert.ok(Math.abs(read()[0]-14/9)<1e-12);
    book.editCell(0,1,2,"");
    assert.deepEqual(read(),[1]);
    book.editCell(0,2,2,"FALSE");
    assert.deepEqual(read(),[2.25]);
    book.editCell(0,1,2,"=1/0");
    assert.deepEqual(read(),["#DIV/0!"]);
  });
});

test("XLSX-721~730 기존 내용 보호, 조건 변경과 재열기",async()=>{
  const book=await databaseBook();
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    const selection={sheetId,cells:{anchor:{row:0,col:2}}};
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    const insert=(dest,replace)=>insertMath(api,dest,entry("DVAR"),"A5:E11,4,A14:A15",replace);
    const dest=()=>readDestination(api,selection);
    const stale=await dest();
    await assert.rejects(insert(stale,false),/확인/);
    book.editCell(0,14,0,"부산");
    await assert.rejects(insert(stale,true),/변경/);
    await insert(await dest(),true);
    assert.equal((await dest()).cell.value.value,5000);
    const reopened=openWorkbook(book.save());
    try {
      reopened.editCell(0,14,0,"서울");
      const result=await readDestination({readCells:p=>reopened.readCells(p)},selection);
      assert.ok(Math.abs(result.cell.value.value-17500/3)<1e-10);
    } finally {reopened.dispose();}
  } finally {book.dispose();}
});
