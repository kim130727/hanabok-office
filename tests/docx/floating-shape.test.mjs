import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";

const {initial,defaultBox,kinds,keys,emu,validate,validateBox,changed,insertPoint,validatePoints}=
  await importTsModule("src/adapters/office/docxFloatingShape.ts");

test("DOCX-501 직선의 가로·세로 방향과 음수 오프셋",()=>{
  const d={...initial,kind:"line",x:"-9.25",flip:true};
  assert.deepEqual(validate({...d,w:"0"}),{w:0,h:914400});
  assert.deepEqual(validate({...d,h:"0"}),{w:1828800,h:0});
  assert.throws(()=>validate({...d,h:"0",w:"0"}));
  assert.equal(emu(d.x,true),-117475);
  for (const v of [""," ","-1","1e8","NaN"]) assert.throws(()=>emu(v));
});
test("DOCX-502~506 프리셋과 리본 명령 연결, 빈 크기 차단",()=>{
  assert.deepEqual(keys.slice(1,-1),["roundRect","triangle","diamond","wedgeRoundRectCallout","rightArrow"]);
  keys.forEach((kind,i)=>{
    assert.equal(kinds[kind][1],"docx."+(501+i));
    validate({...initial,kind});
    if (i) assert.throws(()=>validate({...initial,kind,w:"0"}));
  });
  assert.throws(()=>validate({...initial,kind:"invalid"}));
});
test("DOCX-507 자유형 점 추가·닫기와 경로 오류",()=>{
  const points=insertPoint(initial.points,0);
  assert.deepEqual(points[1],{x:18,y:13});
  assert.equal(initial.points.length,5);
  validatePoints(points,true);
  const [a,b]=points;
  validatePoints([a,b],false);
  for (const p of [[a,b],[a,b,b],[a,b,a],[a,b,{x:101,y:2}],[a,b,{x:NaN,y:1}],
    [{x:0,y:0},{x:10,y:10},{x:20,y:20}],Array(129).fill(a)]) assert.throws(()=>validatePoints(p,true));
});
test("DOCX-508~509 기존 본문 유지와 수직 정렬 변경 감지",()=>{
  for (const align of ["t","ctr","b"]) {
    const box={...defaultBox,align};
    validate({...initial,box,label:"첫째 줄\n둘째 줄"});
    assert.equal(changed(defaultBox,box),align!=="ctr");
  }
  assert.throws(()=>validate({...initial,label:"x\0y"}));
  assert.throws(()=>validate({...initial,label:"x".repeat(2001)}));
  assert.throws(()=>validateBox({...defaultBox,align:"bad"},300000,300000));
});
test("DOCX-510 상자 여백 합과 EMU 왕복",()=>{
  const inset={lIns:"1",rIns:"2.25",tIns:"2",bIns:"1"};
  const box={...defaultBox,inset};
  validateBox(box,emu("3.25")+1,emu("3")+1);
  assert.throws(()=>validateBox(box,emu("3.25"),emu("3")+1));
  assert.throws(()=>validateBox(box,emu("4"),emu("3")));
  for (const n of [0,1,56237,2147483647]) assert.equal(emu(String(n/12700)),n);
  assert.equal(changed(box,{...box,inset:{...inset,lIns:"1.00"}}),false);
});
