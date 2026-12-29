import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";
const {layout,regions,look,mask,changed,rowFlags,validDesign}=await importTsModule("src/adapters/office/docxTableStyle.ts");
const cell=(row,column,span=1)=>({key:row+"."+column,column,span});
function grid(n,m) {
  return {grid:Array(m).fill(100),rows:Array.from({length:n},(_,i)=>({cells:Array.from({length:m},(_,j)=>cell(i,j))}))};
}
const design=(...keys)=>({fills:Object.fromEntries(keys.map(k=>[k,"00FF88"])),rows:"1",cols:"1"});
const all=design(...regions);
const names=row=>row.map(c=>c.region);
test("DOCX-431~433 첫 열·마지막 열·마지막 행의 우선순위와 적용 비트",()=>{
  const d=design("firstCol","lastCol","lastRow");
  const a=layout(grid(3,4),d);
  assert.deepEqual(names(a[0]),["firstCol",undefined,undefined,"lastCol"]);
  assert.deepEqual(names(a[2]),Array(4).fill("lastRow"));
  assert.equal(mask(look(d),"8001"),"87C1");
  assert.equal(mask(look(all),""),"01E0");
  assert.equal(a[2][3].bits.map(Number).join(""),"010100000001");
});
test("DOCX-434~435 첫 행 다음부터 두 행씩 반복하고 마지막 행은 제외",()=>{
  const d={...design("band1Horz","band2Horz","firstRow","lastRow"),rows:"2"};
  assert.deepEqual(layout(grid(8,2),d).map(r=>r[0].region),["firstRow","band1Horz","band1Horz",
    "band2Horz","band2Horz","band1Horz","band1Horz","lastRow"]);
  assert.equal(rowFlags(d,3,8).map(Number).join(""),"000000010000");
});
test("DOCX-436~437 홀짝 열과 행이 겹치면 열 밴드를 표시",()=>{
  const d={...all,cols:"2"};
  assert.deepEqual(names(layout(grid(4,7),d)[1]),["firstCol","band1Vert","band1Vert",
    "band2Vert","band2Vert","band1Vert","lastCol"]);
  assert.equal(layout(grid(3,3),{...d,cols:"0"})[1][1].region,"band1Horz");
  assert.equal(layout(grid(3,3),design("band2Vert"))[1][0].fill,undefined);
});
test("DOCX-438~439 병합 영역의 모서리와 한 셀 표",()=>{
  const table=grid(3,3);
  table.rows[0].cells=[cell(0,0,2),cell(0,2)];
  table.rows[1].cells=[cell(1,0),cell(1,1,2)];
  table.rows[2].cells=[cell(2,0),cell(1,1,2)];
  const result=layout(table,all);
  assert.equal(result[0][0].region,"nwCell");
  assert.equal(result[1][1].region,"seCell");
  assert.equal(result[1][1].rowSpan,2);
  assert.equal(result[2][1].rowSpan,0);
  assert.equal(layout(grid(1,1),all)[0][0].region,"seCell");
  assert.equal(layout(grid(2,2),design("nwCell"))[0][1].fill,undefined);
});
test("DOCX-440 밴드 크기 0~3, 색 검증과 변경 판별",()=>{
  for (const n of ["0","1","2","3"]) validDesign({...all,rows:n,cols:n});
  for (const n of ["","0.5","-1","4","01"]) assert.throws(()=>validDesign({...all,cols:n}));
  assert.throws(()=>validDesign({...all,fills:{seCell:"red"}}));
  assert.equal(changed(all,{...all}),false);
  assert.equal(changed(all,{...all,rows:"3"}),true);
  assert.equal(changed(all,design("firstCol")),true);
  assert.equal(look({...all,rows:"0"}).noHBand,true);
});
