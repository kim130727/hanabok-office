import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";

const {defaults,nextId,keys,validate}=await importTsModule("src/adapters/office/docxNotes.ts");
const draft=defaults("footnote","3");
test("DOCX-571~573,578 종류별 구분선과 안내 입력",()=>{
  assert.deepEqual(keys("footnote"),["separator","continuationSeparator","continuationNotice"]);
  assert.deepEqual(keys("endnote"),["separator"]);
  for(const value of [" ","\u0001","x".repeat(121)])
    assert.throws(()=>validate({...draft,separator:{mode:"text",value}}));
  assert.doesNotThrow(()=>validate({...draft,continuationNotice:{mode:"text",value:"다음 쪽에 계속"}}));
});
test("DOCX-571~573 특수 각주 ID 충돌 방지",()=>{
  assert.equal(nextId(["-1","0","1","3"]),"2");
  for(const ids of [["0","0"],["1","01"],["x"],[""]]) assert.throws(()=>nextId(ids));
});
test("DOCX-575,577 시작 번호는 종류별로 보존하거나 정수만 허용",()=>{
  for (const kind of ["footnote","endnote"]) {
    for(const start of ["","1","32767"]) assert.doesNotThrow(()=>validate({...defaults(kind),start}));
    for(const start of ["0","-2","3.5","32768","1e2"]) assert.throws(()=>validate({...defaults(kind),start}));
  }
});
test("DOCX-574,576 기호와 본문 참조 입력 검사",()=>{
  assert.doesNotThrow(()=>validate({...draft,mark:"custom",symbol:"※"}));
  for(const symbol of ["","1 2","*****","\u0000"]) assert.throws(()=>validate({...draft,mark:"custom",symbol}));
  assert.throws(()=>validate({...draft,ref:"",align:"superscript"}));
});
test("DOCX-579~580 미주에 각주 전용 배치 설정을 적용하지 않음",()=>{
  for(const option of [{split:"allow"},{position:"pageBottom"},{mark:"custom",symbol:"*"}]) {
    assert.doesNotThrow(()=>validate({...draft,...option}));
    assert.throws(()=>validate({...defaults("endnote","3"),...option}));
  }
});
