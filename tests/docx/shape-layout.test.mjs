import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";

const {actions,align,bounds,heights,project,reorder}=await importTsModule("src/adapters/office/docxShapeLayout.ts");
test("DOCX-511~520 선택 창의 명령과 각 배열 작업 연결",()=>{
  assert.deepEqual([...new Set(Object.values(actions).map(v=>v[1]))],Array.from({length:8},(_,i)=>"docx."+(512+i)));
  assert.throws(()=>bounds([]));
});
test("DOCX-512~513 음수 좌표를 포함한 그룹화와 이동·배율 변경 후 그룹 해제",()=>{
  const group=bounds([{x:-80,y:10,w:40,h:35},{x:0,y:30,w:60,h:30}]);
  assert.deepEqual(group,{x:-80,y:10,w:140,h:50});
  const child={x:80,y:20,w:60,h:30};
  assert.deepEqual(project(group,{x:0,y:0,w:140,h:50},child),{x:0,y:30,w:60,h:30});
  assert.deepEqual(project({...group,w:280,h:100},{x:10,y:-10,w:140,h:50},child),{x:60,y:70,w:120,h:60});
  assert.throws(()=>project(group,{...group,w:0},child));
  assert.throws(()=>project({...group,x:2147483647},group,child));
});
test("DOCX-514~517 연속 및 비연속 다중 선택 순서를 보존하고 층 경계를 지킨다",()=>{
  const stack=[1,2,3,4,5,6],ids=new Set([2,3,5]);
  assert.deepEqual(reorder(stack,ids,"front"),[1,4,6,2,3,5]);
  assert.deepEqual(reorder(stack,ids,"back"),[2,3,5,1,4,6]);
  assert.deepEqual(reorder(stack,ids,"forward"),[1,4,2,3,6,5]);
  assert.deepEqual(reorder(stack,ids,"backward"),[2,3,1,5,4,6]);
  assert.deepEqual(stack,[1,2,3,4,5,6]);
  assert.deepEqual(heights([100,100,100],98,102),[99,100,101]);
  assert.deepEqual(heights([4294967295,4294967295]),[4294967294,4294967295]);
  assert.throws(()=>heights([1,1],0,2));
});
test("DOCX-518~519 여섯 정렬 기준과 좌표 범위 확인",()=>{
  const r={x:10,y:3,w:10,h:8},b={x:-10,y:-20,w:60,h:48};
  for(const [op,x] of [["left",-10],["center",15],["right",40]]) assert.deepEqual(align(r,b,op),{x,y:3});
  for(const [op,y] of [["top",-20],["middle",0],["bottom",20]]) assert.deepEqual(align(r,b,op),{x:10,y});
  assert.throws(()=>align(r,{...b,x:2147483647},"right"));
});
