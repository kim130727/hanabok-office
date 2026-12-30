import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";
const {policy,permissions,validateRelease,validateText,modeOf}=await importTsModule("src/adapters/office/docxProtection.ts");
const state=(mode,range=false,extra=false)=>policy(mode,"1","1",extra,range,false);
test("DOCX-621~625 보호 유형별 허용 동작과 호스트 권한",()=>{
  for (const [mode,allowed] of Object.entries({none:"plain",comments:"comment",trackedChanges:"tracked",forms:"form",readOnly:""})) {
    const config=state(mode);
    assert.equal(config.active,true);
    const access=permissions(config,true);
    assert.equal(access.release,true);
    assert.deepEqual(Object.keys(access).filter(k=>k!=="release"&&access[k]),allowed?[allowed]:[]);
    assert.ok(!Object.values(permissions(config,false)).some(Boolean));
  }
});
test("DOCX-626 모두에게 허용된 범위만 대상으로 제한",()=>{
  assert.equal(permissions(state("readOnly",true),true).region,true);
  assert.equal(permissions(state("readOnly",true,true),true).region,false);
  assert.equal(permissions(state("forms",true),true).form,false);
  assert.equal(permissions(policy("readOnly","on","",false,true,true),true).region,false);
});
test("DOCX-627~628 보호 표시와 미지원 설정 보존",()=>{
  for (const flag of ["true","1","on"]) assert.equal(policy("readOnly",flag,"",false,false,false).active,true);
  assert.equal(policy("readOnly","0","",false,false,false).active,false);
  for (const mode of ["unknown","constructor","__proto__"]) {
    assert.equal(modeOf(mode),undefined);
    assert.equal(permissions(state(mode),true).release,false);
  }
  assert.ok(!Object.values(permissions(state("readOnly",false,true),true)).some(Boolean));
});
test("DOCX-629 해제 권한과 명시적 동의 모두 필요",()=>{
  assert.throws(()=>validateRelease(true,false));
  assert.throws(()=>validateRelease(false,true));
  assert.doesNotThrow(()=>validateRelease(true,true));
});
test("DOCX-630 보호 사본과 허용 텍스트 검사",()=>{
  assert.equal(permissions(state("readOnly"),true).apply,false);
  for (const v of ["줄\n바꿈","\0","a".repeat(32768)]) assert.throws(()=>validateText(v));
  assert.doesNotThrow(()=>validateText("검토 <&> 😀"));
});
