import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";
const {initialRange,area,dimensions,selectionText,commands,selecting}=await importTsModule("src/adapters/office/docxStructure.ts");
const cell=(row,column,span=1)=>({column,span,key:row+"."+column});
const grid=[2000,2000,2000];
const table={grid,rows:[{cells:[cell(0,0),cell(0,1),cell(0,2)]},
  {cells:[cell(1,0),cell(0,1),cell(1,2)]},{cells:[cell(2,0,2),cell(2,2)]}]};
const p={top:0,bottom:0,left:0,right:0};
const whole={top:0,bottom:2,left:0,right:2};
test("DOCX-441~442 가로·세로 병합 경계와 전체 행·열 복제",()=>{
  assert.throws(()=>area(table,"rows",p),/세로/);
  assert.throws(()=>area(table,"cols",p),/가로/);
  assert.deepEqual(area(table,"rows",{...p,bottom:1}),{...whole,bottom:1});
  assert.deepEqual(area(table,"cols",{...p,right:1}),{...whole,right:1});
  assert.throws(()=>area({grid,rows:[{cells:[cell(0,1),cell(0,2)]}]},"cols",p),/모든 행/);
});
test("DOCX-443 셀 영역 선택과 중간에서 시작한 세로 병합",()=>{
  assert.deepEqual(initialRange(table,1,1),{top:0,bottom:1,left:1,right:1});
  assert.deepEqual(initialRange(table,2,0),{top:2,bottom:2,left:0,right:1});
  assert.deepEqual(area(table,"range",p),p);
  for (const r of [{left:1},{bottom:3},{top:-1},{right:1.5}]) assert.throws(()=>area(table,"range",{...p,...r}));
});
test("DOCX-444~446 전체 선택과 병합된 칸의 구분자 보존",()=>{
  assert.deepEqual(commands.filter(selecting),["range","row","column","all"]);
  assert.deepEqual(area(table,"row",{...p,top:2,bottom:2}),{...whole,top:2});
  assert.deepEqual(area(table,"column",{...p,left:2,right:2}),{...whole,left:2});
  const values=[["가","나","다"],["라","","바"],["합계","완료"]];
  assert.equal(selectionText(table,area(table,"all",p),values,"pipe"),"가|나|다\n라||바\n합계||완료");
});
test("DOCX-447~448 첫 행과 병합 중간 나누기 차단 및 결합 범위",()=>{
  assert.throws(()=>area(table,"split",p),/두 번째/);
  assert.throws(()=>area(table,"split",{...p,top:1}),/세로/);
  assert.deepEqual(area(table,"split",{...p,top:2}),{...whole,top:2});
  assert.deepEqual(area(table,"join",p),whole);
});
test("DOCX-449~450 빈 셀과 끝 구분자, 서로 다른 열 수 검사",()=>{
  for(const [sep,mark] of [["tab","\t"],["comma",","],["pipe","|"]]) {
    const lines=["가"+mark+mark,"나"+mark+" 다 "+mark+"라"];
    assert.deepEqual(dimensions(lines,sep),{rows:2,cols:3});
    assert.throws(()=>dimensions([...lines,"한 열"],sep),/열 수/);
  }
  assert.throws(()=>dimensions([], "tab"));
  assert.throws(()=>dimensions(["|".repeat(63)],"pipe"),/63/);
  assert.deepEqual(area(table,"to",p),whole);
});
