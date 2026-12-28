import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";
const {underlineRange,underlineSlices,underlineOptions}=await importTsModule("src/adapters/office/docxUnderline.ts");

function editor(){
  return {
    flushPendingInput:async()=>{},
    readSelectionInfo:async()=>({paraId:"p",before:"앞 동일 ",selectedText:"동일",after:" 끝"}),
    readParagraphs:async()=>({ok:true,version:"v1",paragraphs:[{text:"앞 동일 동일 끝",story:"body",atoms:[]}]}),
  };
}
test("DOCX-281~288 반복된 문구에서 선택한 두 번째 구간에만 형식 적용",async()=>{
  const api=editor();
  const range=await underlineRange(api);
  assert.deepEqual(underlineOptions.map(a=>a[1]),["single","words","double","thick","dotted","dashLong","wave","wavyDouble"]);
  assert.deepEqual(underlineSlices(["앞 동일 동","일 끝"],range.start,range.end).map(s=>s.text.slice(s.start,s.end)),["동","일"]);
  assert.deepEqual(underlineSlices(["가","나다","라"],1,3),[{index:1,start:0,end:2,text:"나다"}]);
});
test("DOCX-289~290 빈 선택, 문단 변경, 범위 초과 시 중단",async()=>{
  const api=editor();
  assert.throws(()=>underlineSlices(["문서"],0,3),/선택/);
  api.readSelectionInfo=async()=>({paraId:"p",before:"",selectedText:"다른 문장",after:""});
  await assert.rejects(underlineRange(api),/문단/);
  api.readSelectionInfo=async()=>null;
  await assert.rejects(underlineRange(api),/선택/);
});
