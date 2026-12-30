import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";

const {printDefaults,paragraphRange,printOrder,printBox}=await importTsModule("src/adapters/office/docxPrint.ts");
const defaults=printDefaults(-1);
const order=(patch,n=6,current=2)=>printOrder({...defaults,...patch},n,current);
test("DOCX-651 선택 문단의 시작과 끝 경계 검사",()=>{
  assert.deepEqual(paragraphRange(printDefaults(2),3),[2,2]);
  for (const [first,last] of [[-1,1],[1,0],[1,3],[0.1,2]]) assert.throws(()=>paragraphRange({first,last},3));
});
test("DOCX-652 현재 쪽과 조판 전 상태",()=>{
  assert.deepEqual(order({scope:"current"}),[2]);
  for (const current of [0,7,NaN,2.1]) assert.throws(()=>order({scope:"current"},6,current));
  assert.throws(()=>order({},0));
});
test("DOCX-653 범위 입력 순서와 중복 제거",()=>{
  assert.deepEqual(order({scope:"range",range:"5, 1 - 3,2,4-6"}),[5,1,2,3,4,6]);
  for (const range of ["","0","-1","6-3","1-7","1,,3","1.5","1-","1e2","2," ])
    assert.throws(()=>order({scope:"range",range}));
});
test("DOCX-654~656 원래 쪽 번호로 홀짝을 거른 뒤 역순",()=>{
  assert.deepEqual(order({scope:"range",range:"2-6",parity:"odd",reverse:true}),[5,3]);
  assert.deepEqual(order({parity:"even"}),[2,4,6]);
  assert.throws(()=>order({scope:"current",parity:"odd"}));
  assert.deepEqual(order({scope:"selection",parity:"odd"},3),[1,3]);
});
test("DOCX-657 한 쪽은 원본 크기, 두 쪽은 가로 A4에 비율 유지",()=>{
  assert.deepEqual(printBox(410,600,1,false),{paper:[410,600],box:{width:410,height:600,x:0,y:0}});
  const a=printBox(600,900,0,true),b=printBox(900,600,1,true);
  assert.deepEqual(a.paper,[841.89,595.28]);
  assert.ok(a.box.x+a.box.width<b.box.x);
  assert.ok(Math.abs(a.box.width/a.box.height-2/3)<1e-6);
  assert.ok(b.box.y>0&&b.box.x+b.box.width<a.paper[0]);
  assert.deepEqual(a,printBox(600,900,2,true));
  assert.throws(()=>printBox(NaN,750,0,true));
});
test("DOCX-658~660 주석과 숨김 텍스트는 기본 제외, 배경 그림은 유지",()=>{
  assert.equal(defaults.comments,false);
  assert.equal(defaults.hidden,false);
  assert.equal(defaults.background,true);
});
