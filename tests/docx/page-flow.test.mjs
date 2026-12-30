import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";

const {flowText,physicalSections,inlineMinimum}=await importTsModule("src/adapters/office/docxPageFlow.ts");
const {pageCounts}=await importTsModule("src/adapters/office/docxInfoFields.ts");
const plain=s=>s.replaceAll("\u2060","");

test("DOCX-661~662 긴 단어와 URL의 원문, 이스케이프 묶음 보존",()=>{
  const word="Z".repeat(900)+"👩‍💻e\u0301";
  assert.equal(flowText(word),word);
  const url="https://example.org/a%20b/%EA%B0%80?x="+word+"&a=한글과";
  const result=flowText(url);
  assert.ok(result.includes("%\u20602\u20600"));
  assert.equal(plain(result),url);
  assert.equal(flowText(result),result);
});
test("DOCX-663~665 비분리 공백과 하이픈, 소프트 하이픈 원문 보존",()=>{
  for (const mark of ["\u00a0","\u2011","\u00ad"]) {
    const word="abc"+mark+"def";
    assert.equal(flowText(word),word);
  }
});
test("DOCX-666 한글 조사와 앞 음절 결합, 어절 내부와 기존 힌트 보존",()=>{
  for (const suffix of ["는","을","의","에","와","으로","에서","에서는","으로부터"]) {
    const input="앞 문단"+suffix+" 다음 줄";
    const output=flowText(input);
    assert.ok(output.includes(["단",...suffix].join("\u2060")));
    assert.equal(plain(output),input);
    assert.equal(flowText(output),output);
  }
  assert.equal(flowText("가는길 abc 는 2026"),"가는길 abc 는 2026");
  assert.equal(flowText("국어를."),"국어\u2060를.");
});
test("DOCX-667 인라인 높이와 상하 거리 합산, 잘못된 크기 무시",()=>{
  assert.equal(inlineMinimum(1143000,0,0),1800);
  assert.equal(inlineMinimum(1143000,635,1),1802);
  for (const cy of [-1,NaN,0,1e12]) assert.equal(inlineMinimum(cy,0,0),0);
});
const map={
  pages:[0,0,1,1].map((sectionIndex,pageIndex)=>({pageIndex,sectionIndex,parityFiller:pageIndex===2})),
  paragraphs:["a","b","c"],
  fragments:[{pageIndex:0,blockId:"a"},{pageIndex:1,blockId:"a"},{pageIndex:1,blockId:"b"},
    {pageIndex:1,blockId:"b"},{pageIndex:3,blockId:"c"}],
};
test("DOCX-669~670 구역 공유 쪽과 홀짝 맞춤용 빈 쪽, 중복 조각 집계",()=>{
  const result=physicalSections(map,4,[1,2,2],2);
  assert.deepEqual(pageCounts(2,4,result),[2,3]);
  assert.deepEqual(result[2].sections,[2]);
});
test("DOCX-669 불완전한 페이지 맵과 문단 불일치 거부",()=>{
  for(const patch of [{pages:map.pages.slice(1)},{paragraphs:["a","a","b"]},{paragraphs:["a"]},
    {fragments:[{pageIndex:4,blockId:"a"}]},{pages:map.pages.toReversed()}])
    assert.equal(physicalSections({...map,...patch},4,[1,2,2],2),undefined);
});
