import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {evaluateCases,formulas,mathWorkbook} from "../../verification/office-oracle/xlsx-integer-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {integerFunctions:entries,mathFormula,readDestination,insertMath,selectedCell}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const baseline=JSON.parse(await readFile("verification/office-oracle/xlsx-integer-baseline.json","utf8"));
const selection=(row,col)=>({sheetId:"sheet:0",chartId:null,cells:{anchor:{row,col},focus:{row,col}}});

test("XLSX-401~410 갤러리 명령, 셀 주소 경계와 상대·절대 참조",()=>{
  assert.deepEqual(entries.map(e=>e.id),Array.from({length:10},(_,i)=>"xlsx."+(401+i)));
  assert.equal(selectedCell(selection(1048575,16383)).range.a1,"XFD1048576");
  assert.throws(()=>selectedCell(null));
  assert.equal(mathFormula(entries[0],' $a1:B$3, -3.5, true, "abc" ',"D5"),'SUMSQ($A1:B$3,-3.5,TRUE,"abc")');
  for (const e of entries) assert.ok(mathFormula(e,e.example,"D5").startsWith(e.name+"("));
});
test("XLSX-401~410 인수 개수, 직접 순환, 외부 참조, 과도한 정밀도 거부",()=>{
  for (const arg of ["","1,","$B$2","C3:A1","XFE1","A1048577","1) + SUM(4","Sheet!C9",
    "[book.xlsx]Sheet!C4","1E500","9007199254740992","2,".repeat(255)+"3"])
    assert.throws(()=>mathFormula(entries[0],arg,"B2"),arg);
  assert.throws(()=>mathFormula(entries[1],"A2:A3","F2"));
  assert.throws(()=>mathFormula(entries[6],"A1:A2,B1","F2"));
  assert.throws(()=>mathFormula(entries[8],"A1,B1","F2"));
});
test("XLSX-401~410 Excel 기준 51건과 WASM 계산, 수식 및 저장 캐시 재열기",async()=>{
  const book=await mathWorkbook();
  let reopened;
  try {
    const target=evaluateCases(book);
    assert.equal(formulas.length,51);
    assert.deepEqual(baseline.cases.map(c=>c.formula),formulas);
    const saved=book.save(),pkg=inspectOoxmlPackage(saved,"xlsx");
    assert.deepEqual(pkg.errors,[]);
    const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
    const stored=Array.from(xml.matchAll(/<c r="F(\d+)"[^>]*><f>(.*?)<\/f><v>(.*?)<\/v><\/c>/g));
    assert.equal(stored.length,formulas.length);
    stored.forEach(([,row,f,value],i)=>{
      assert.equal(Number(row),i+1);
      assert.equal(f.replaceAll("&quot;",'"'),formulas[i]);
      assert.equal(value,String(baseline.cases[i].excel),formulas[i]);
    });
    reopened=openWorkbook(saved);
    for (const handle of [book,reopened]) {
      const result=handle.readCells({ranges:[target]});
      assert.deepEqual(result.calculation.unevaluatedCells,[]);
      result.ranges[0].cells.forEach(([cell],i)=>{
        const {formula,excel}=baseline.cases[i];
        assert.equal(cell.formula,formula);
        assert.equal(cell.value.value,excel,formula);
        assert.equal(cell.value.kind,typeof excel==="number"?"number":"error");
      });
    }
  } finally {reopened?.dispose();book.dispose();}
});
test("XLSX-401~410 편집 API로 10개 모두 추가, 참조 갱신과 오류 결과",async()=>{
  const book=await mathWorkbook();
  try {
    for (const [i,entry] of entries.entries()) {
      const dest=await readDestination(book,selection(i,6));
      await insertMath(book,dest,entry,i===0?"A1:A3":entry.example,false);
      const updated=await readDestination(book,selection(i,6));
      assert.equal(updated.cell.formula,mathFormula(entry,i===0?"A1:A3":entry.example,"G"+(i+1)));
    }
    book.editCell(0,0,0,"6");
    assert.equal((await readDestination(book,selection(0,6))).cell.value.value,77);
    const dest=await readDestination(book,selection(0,6));
    await insertMath(book,dest,entries[6],"1,0",true);
    assert.deepEqual((await readDestination(book,selection(0,6))).cell.value,{kind:"error",value:"#DIV/0!"});
  } finally {book.dispose();}
});
test("XLSX-401~410 기존 값, 버전 변경, 편집 거부 시 데이터 보존",async()=>{
  const book=await mathWorkbook();
  try {
    const dest=await readDestination(book,selection(0,0));
    await assert.rejects(insertMath(book,dest,entries[0],"1,2",false),/기존/);
    book.editCell(0,0,0,"7");
    await assert.rejects(insertMath(book,dest,entries[0],"1,2",true),/변경/);
    assert.equal((await readDestination(book,selection(0,0))).cell.value.value,7);
    for (const code of ["read-only","locked-target"]) {
      const api={applyEdits:async()=>({ok:false,failure:{code}})};
      await assert.rejects(insertMath(api,dest,entries[0],"1,2",true),/잠긴/);
    }
  } finally {book.dispose();}
});
