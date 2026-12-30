import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {importTsModule} from "../../verification/import-ts.mjs";
import {mathWorkbook} from "../../verification/office-oracle/xlsx-integer-cases.mjs";
import {cases,matrixWorkbook} from "../../verification/office-oracle/xlsx-matrix-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {matrixFunctions,mathPlan,readDestination,insertMath}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>matrixFunctions.find(e=>e.name===name);
const plan=(name,args,at="H1")=>mathPlan(entry(name),args,at);
const selection=(row,col)=>({sheetId:"sheet:0",chartId:null,cells:{anchor:{row,col},focus:{row,col}}});

test("XLSX-441~446 난수, 로마 숫자, 진법 인수와 선택 항목",()=>{
  assert.equal(matrixFunctions.length,10);
  matrixFunctions.forEach((e,i)=>{
    assert.equal(e.id,"xlsx."+(441+i));
    assert.ok(plan(e.name,e.example).formula.startsWith(e.name+"("));
  });
  assert.equal(plan("RAND","").formula,"RAND()");
  assert.equal(plan("ROMAN","499, false").formula,"ROMAN(499,FALSE)");
  assert.equal(plan("BASE","a2,16").formula,"BASE(A2,16)");
  assert.equal(plan("DECIMAL",'"ff",16').formula,'DECIMAL("ff",16)');
  for (const [fn,args] of [["RAND","1"],["RANDBETWEEN","1"],["ROMAN","1,2,3"],["ARABIC","A1:A2"],
    ["BASE","1"],["BASE","10,2,3,4"],["DECIMAL","1,H1"]]) assert.throws(()=>plan(fn,args));
});

test("XLSX-447~450 크기, 경계, 겹침과 절대 참조",()=>{
  for (const [fn,args,at] of [["MDETERM","A1:B3"],["MINVERSE","A1:B3"],["MINVERSE","B2:A1"],
    ["MMULT","A1:B2,A1:B3"],["MMULT","A1:B3,D1:E2","C1"],["MUNIT","1.5"],["MUNIT","0"],
    ["MUNIT","A1"],["MUNIT","33"],["MUNIT","2","XFD1"],["MUNIT","2","Z1048576"],
    ["MINVERSE","A1:Q17","AA1"],["MINVERSE","B2:C3","A1"],["MMULT","A1:B2,Sheet1!A1:B2"]])
    assert.throws(()=>plan(fn,args,at),fn+" "+args);
  const grid=plan("MMULT","$A$1:$B$3,$A$1:$B$2","Z1");
  assert.equal(grid.range,"Z1:AA3");
  assert.equal(grid.formulas[2][1],"MMULT($A$3:$B$3,$B$1:$B$2)");
});

test("XLSX-441~450 Excel 기준, 난수 범위, 수식 캐시와 재열기",async()=>{
  const baseline=JSON.parse(await readFile("verification/office-oracle/xlsx-matrix-baseline.json","utf8"));
  const {before,after,bytes}=await matrixWorkbook();
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const name of ["ARABIC","BASE","DECIMAL","MUNIT"]) assert.ok(xml.includes("_xlfn."+name+"("));
  assert.equal(cases.length,78);
  assert.equal(baseline.cases.length,cases.length);
  for (const [i,c] of cases.entries()) {
    const expected=baseline.cases[i];
    assert.equal(expected.formula,c.formula);
    assert.deepEqual(expected.bounds,c.bounds);
    const formulas=c.formulas.flat();
    if (!c.bounds) assert.equal(expected.values.length,formulas.length);
    for (const grid of [before[i],after[i]]) {
      assert.deepEqual(grid.map(row=>row.map(cell=>cell.formula)),c.formulas);
      grid.flat().forEach(({value},j)=>{
        if (c.bounds) {
          const [min,max]=c.bounds;
          assert.ok(typeof value==="number"&&value>=min&&(c.formula==="RAND()"?value<max:Number.isInteger(value)&&value<=max),c.formula);
        } else {
          const v=expected.values[j];
          if (typeof v==="number") assert.ok(typeof value==="number"&&Math.abs(value-v)<=1e-12*Math.max(1,Math.abs(v)),c.formula);
          else assert.equal(value,v,c.formula);
        }
      });
    }
  }
});

test("XLSX-448~450 전체 행렬을 한 번에 입력하고 원본 변경 시 재계산",async()=>{
  const book=await mathWorkbook();
  try {
    const dest=await readDestination(book,selection(0,7));
    await insertMath(book,dest,entry("MMULT"),"A1:B3,A1:B2",false);
    const values=()=>book.readCells({ranges:[{sheetId:dest.target.sheetId,range:{kind:"a1",a1:"H1:I3"}}]})
      .ranges[0].cells.map(row=>row.map(c=>c.value.value));
    assert.deepEqual(values(),[[13,5],[20,8],[27,11]]);
    book.editCell(0,0,0,"6");
    assert.deepEqual(values(),[[40,8],[32,8],[42,11]]);
    const before=await readDestination(book,selection(0,6));
    await assert.rejects(insertMath(book,before,entry("MUNIT"),"2",true),/기존 내용/);
    assert.equal((await readDestination(book,selection(0,6))).occupied,false);
    assert.deepEqual(values(),[[40,8],[32,8],[42,11]]);
    book.editCell(0,4,2,"5");
    await assert.rejects(insertMath(book,before,entry("MUNIT"),"1",false),/변경/);
  } finally {book.dispose();}
});
