import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";
const {edgeKeys,emu,percent,plain,recolor,same,styles,validate}=await importTsModule("src/adapters/office/docxPictureEffects.ts");
function sample(d,r=120,g=120,b=120) {
  const pixels=Uint8ClampedArray.of(r,g,b,73);
  recolor(pixels,{...plain,...d});
  assert.equal(pixels[3],73);
  return [...pixels.slice(0,3)];
}
test("DOCX-491~492 밝기·대비 범위와 1/1000% 단위, 투명도 보존",()=>{
  assert.equal(percent(-9.123),-9123);
  assert.equal(percent(100),100000);
  assert.deepEqual(sample({bright:100}),[255,255,255]);
  assert.deepEqual(sample({bright:-100}),[0,0,0]);
  assert.deepEqual(sample({contrast:-100},0,10,255),[128,128,128]);
  assert.deepEqual(sample({contrast:100},0,160,255),[0,255,255]);
  for (const n of [101,-101,Infinity,NaN]) {
    assert.throws(()=>validate({...plain,bright:n}));
    assert.throws(()=>validate({...plain,contrast:n}));
  }
});
test("DOCX-493~494 회색조와 흑백 임계값 구분",()=>{
  assert.deepEqual(sample({mode:"grayscl"},255,0,0),[76,76,76]);
  assert.deepEqual(sample({mode:"biLevel",threshold:49}),[0,0,0]);
  assert.deepEqual(sample({mode:"biLevel",threshold:40}),[255,255,255]);
  assert.throws(()=>validate({...plain,mode:"biLevel",threshold:-1}));
  assert.ok(same(plain,{...plain,threshold:90}));
});
test("DOCX-495 두 색 사이를 원본 명도에 따라 보간",()=>{
  const style={mode:"duotone",dark:"#123456",light:"#abcdef"};
  assert.deepEqual(sample(style,0,0,0),[18,52,86]);
  assert.deepEqual(sample(style,255,255,255),[171,205,239]);
  assert.throws(()=>validate({...plain,...style,dark:"red"}));
  assert.equal(same({...plain,...style},{...plain,...style,light:"#ABCDEF"}),true);
});
test("DOCX-496~499 효과 반경의 EMU 왕복과 0pt·해제 구분",()=>{
  for (const key of edgeKeys) {
    assert.equal(same(plain,{...plain,[key]:0}),false);
    for (const radius of [0,1,12700,25401,1270000]) {
      validate({...plain,[key]:radius/12700});
      assert.equal(emu(radius/12700),radius);
    }
    for (const value of [-1,101,NaN]) assert.throws(()=>validate({...plain,[key]:value}));
  }
});
test("DOCX-500 스타일별 설정과 효과 해제",()=>{
  for (const [name,d] of Object.entries(styles)) {
    validate(d);
    assert.equal(same(d,plain),name==="효과 없음");
    assert.equal(Object.values(styles).filter(other=>same(d,other)).length,1);
  }
  assert.equal(same(styles["선명하게"],{...styles["선명하게"],bright:5}),false);
});
