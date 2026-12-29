import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";
const {changed,distance,insertPoint,intervals,rectangle,sameShape,size,validate}=await importTsModule("src/adapters/office/docxPictureWrap.ts");
const d={mode:"wrapThrough",side:"bothSides",points:rectangle,gap:{distT:"0",distB:"1",distL:"2",distR:"3"}};
const line=patch=>intervals({...d,...patch},size/2,400,80,240);
test("DOCX-461~462 위아래와 통과 윤곽의 열린 공간",()=>{
  assert.deepEqual(line({mode:"wrapTopAndBottom"}),[]);
  const points=[[0,0],[0,100],[25,100],[25,25],[75,25],[75,100],[100,100],[100,0]].map(([x,y])=>({x:x*216,y:y*216}));
  validate({...d,points});
  assert.deepEqual(line({points}),[[0,80],[120,200],[240,400]]);
  assert.deepEqual(line({points,mode:"wrapTight"}),[[0,80],[240,400]]);
});
test("DOCX-463~465 왼쪽·오른쪽·넓은 쪽과 폭이 같은 경우",()=>{
  assert.deepEqual(line({side:"left"}),[[0,80]]);
  assert.deepEqual(line({side:"right"}),[[240,400]]);
  assert.deepEqual(line({side:"largest"}),[[240,400]]);
  assert.deepEqual(intervals({...d,side:"largest"},100,400,180,350),[[0,180]]);
  assert.deepEqual(intervals({...d,side:"largest"},100,400,100,300),[[0,100]]);
  assert.equal(changed(d,{...d,side:"left"}),true);
});
test("DOCX-466~469 네 방향의 독립적인 pt 입력과 EMU 왕복",()=>{
  assert.equal(distance("9"),114300);
  assert.equal(distance("2.25"),28575);
  for (const n of [0,1,99999,4294967295]) assert.equal(distance(String(n/12700)),n);
  for (const n of [""," ","NaN","-1","400000","Infinity"]) assert.throws(()=>distance(n));
  for (const k of Object.keys(d.gap)) {
    assert.equal(changed(d,{...d,gap:{...d.gap,[k]:"8"}}),true);
    assert.throws(()=>validate({...d,gap:{...d.gap,[k]:"-0.1"}}));
  }
});
test("DOCX-470 마지막 선분 중점 추가, 윤곽 변경과 원본 유지",()=>{
  const points=insertPoint(d.points,3);
  assert.deepEqual(points[4],{x:10800,y:0});
  validate({...d,points});
  assert.equal(changed(d,{...d,points}),true);
  assert.equal(sameShape(d.points,points.slice(0,4)),true);
  assert.equal(d.points.length,4);
});
test("DOCX-470 중복, 교차, 일직선과 유효하지 않은 좌표 제한",()=>{
  const [a,b,c,e]=rectangle;
  for (const points of [[a,b],[a,a,b,c],[a,b,e,c],[a,b,{x:0,y:8000}],[{x:NaN,y:0},b,c,e],Array(257).fill(a)])
    assert.throws(()=>validate({...d,points}));
});
