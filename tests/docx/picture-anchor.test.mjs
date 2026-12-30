import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";
const {changes,offset,policy,preset}=await importTsModule("src/adapters/office/docxPictureAnchor.ts");
const initial={x:{base:"column",pt:"0"},y:{base:"paragraph",pt:"12"},locked:false};
test("DOCX-471~474 가로 기준과 왼쪽 오프셋, 다른 축 보존",()=>{
  for (const base of ["column","page","character","margin"]) {
    assert.deepEqual(changes(initial,{...initial,x:{base,pt:"-2.25"}}),{x:true,y:false,locked:false});
  }
  assert.equal(offset("-2.25"),-28575);
  assert.throws(()=>changes(initial,{...initial,x:{base:"line",pt:"0"}}));
});
test("DOCX-475~477 세로 기준과 부호 있는 EMU 경계 왕복",()=>{
  for (const base of ["paragraph","line","page"])
    assert.deepEqual(changes(initial,{...initial,y:{base,pt:"12.25"}}),{x:false,y:true,locked:false});
  for (const n of [-2147483648,-1,0,1,2147483647]) assert.equal(offset(String(n/12700)),n);
  for (const invalid of ["", " ", "NaN","-1e9","169094","Infinity","0x2","1pt"])
    assert.throws(()=>offset(invalid));
  assert.throws(()=>changes(initial,{...initial,y:{base:"character",pt:"0"}}));
});
test("DOCX-478 앵커 잠금과 해제, 기존 정렬 유지",()=>{
  const locked={...initial,x:{base:"",pt:"0"},locked:true};
  const unlocked={...locked,locked:false};
  assert.deepEqual(changes(locked,unlocked),{x:false,y:false,locked:true});
  assert.throws(()=>changes(locked,preset(locked,"fixed")));
  assert.equal(changes(locked,preset(unlocked,"fixed")).x,true);
  assert.throws(()=>changes(unlocked,{...unlocked,x:{base:"",pt:"1"}}));
});
test("DOCX-479 문단 또는 줄을 따라 이동하고 가로 위치를 유지",()=>{
  const page={...initial,y:{base:"page",pt:"-9"}};
  const move=preset(page,"move");
  assert.equal(policy(page),"custom");
  assert.equal(policy(move),"move");
  assert.deepEqual(move.y,{base:"paragraph",pt:"-9"});
  assert.deepEqual(move.x,initial.x);
  const line={...initial,y:{base:"line",pt:"-9"}};
  assert.deepEqual(preset(line,"move"),line);
});
test("DOCX-480 페이지 위치 고정은 두 축의 기준을 바꾸고 수치와 잠금 상태 유지",()=>{
  const fixed=preset(initial,"fixed");
  assert.equal(policy(fixed),"fixed");
  assert.deepEqual(fixed,{x:{base:"page",pt:"0"},y:{base:"page",pt:"12"},locked:false});
  assert.deepEqual(changes(fixed,preset(fixed,"fixed")),{x:false,y:false,locked:false});
});
