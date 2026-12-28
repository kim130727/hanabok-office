import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";
const {emptyFields,encodeMetric,convertWidth,languageTag,previewMetrics}=await importTsModule("src/adapters/office/docxTypography.ts");

test("DOCX-301~307 자간은 1/20pt, 커닝과 기준선은 1/2pt, 장평은 정수",()=>{
  for(const [key,value,encoded] of [["spacing","-1.15","-23"],["spacing","0.05","1"],["kern","11.5","23"],
    ["w","80","80"],["w","125","125"],["position","-2.5","-5"],["position","1","2"],["kern","0","0"]])
    assert.equal(encodeMetric(key,value),encoded);
  for(const [key,value] of [["spacing","0.01"],["kern","-1"],["w","0"],["w","120.5"],["position","NaN"]])
    assert.throws(()=>encodeMetric(key,value));
});
test("DOCX-308 언어 태그 정규화와 잘못된 입력 차단",()=>{
  assert.equal(languageTag("ko-kr"),"ko-KR");
  assert.equal(languageTag("zh-hant-tw"),"zh-Hant-TW");
  assert.throws(()=>languageTag("ko_KR"));
});
test("DOCX-309 ASCII 전각 왕복 시 한글과 호환 기호 유지",()=>{
  const text="A-1 한글 ① ㍿ 🙂";
  const full=convertWidth(text,"full");
  assert.equal(full,"Ａ－１　한글　①　㍿　🙂");
  assert.equal(convertWidth(full,"half"),text);
  assert.equal(convertWidth(text,"keep"),text);
});
test("DOCX-303, 310 커닝 임계값과 지우기 미리보기",()=>{
  const current={...emptyFields,w:"125",spacing:"-1",kern:"12",position:"1.5"};
  assert.deepEqual(previewMetrics(emptyFields,current,12,false),{spacing:-1,scale:1.25,offset:-1.5,kerning:"normal"});
  assert.equal(previewMetrics(emptyFields,current,11,false).kerning,"none");
  assert.deepEqual(previewMetrics(emptyFields,current,12,true),{spacing:0,scale:1,offset:-0,kerning:"none"});
});
