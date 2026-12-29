import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";

const {search,changes,initial}=await importTsModule("src/adapters/office/docxFind.ts");
const row=(value,area="body",pieces=[])=>({area,value,pieces,label:area});
const match=(value,term,opt={})=>search([row(value)],{...initial,term,...opt}).map(h=>(value+"\n").slice(h.start,h.end));

test("DOCX-681 대소문자와 한글 정규화, 정규식 기호는 일반 글자",()=>{
  assert.deepEqual(match("ABC abc Abc","abc",{exact:true}),["abc"]);
  assert.deepEqual(match("ABC abc Abc","abc"),["ABC","abc","Abc"]);
  assert.deepEqual(match("가 가","가"),["가","가"]);
  assert.deepEqual(match("a.b acb","a.b"),["a.b"]);
});
test("DOCX-682 한글과 숫자, 밑줄, 선택 경계 안팎의 단어 구분",()=>{
  const text="말 말로 한말 말_ 말2 (말)";
  assert.deepEqual(match(text,"말",{whole:true}),["말","말"]);
  assert.deepEqual(match(text,"말",{whole:true,range:{at:0,start:2,end:3}}),[]);
});
test("DOCX-683 이모지 한 글자, 별표의 최소 범위와 이스케이프",()=>{
  const wild={wild:true};
  assert.deepEqual(match("가👨‍👦나 가́나","가?나",wild),["가👨‍👦나"]);
  assert.deepEqual(match("가나 가123나 가\t나","가*나",wild),["가나","가123나"]);
  assert.deepEqual(match("하나복 하나 둘","하*",wild),["하나복","하나"]);
  assert.deepEqual(match("a*?","\\*\\?",wild),["*?"]);
  assert.throws(()=>match("abc","**",wild));
});
test("DOCX-684~685 문단 끝과 탭, 검색 전용 기호 및 리터럴",()=>{
  assert.deepEqual(match("끝","끝^p"),["끝\n"]);
  assert.deepEqual(match("","^p"),["\n"]);
  assert.deepEqual(match("a\tb","a^tb"),["a\tb"]);
  assert.deepEqual(match("^p","^^p"),["^p"]);
  assert.deepEqual(changes([row("끝")],[{at:0,start:1,end:2}],"X"),[]);
});
test("DOCX-686 일치 범위 전체에 직접 지정한 서식",()=>{
  const rows=[row("가나다","body",[{start:0,end:1,b:true},{start:1,end:2,b:true,i:true}])];
  assert.equal(search(rows,{...initial,term:"가나",format:"b"}).length,1);
  for(const [term,format] of [["나다","b"],["가나","i"],["나","u"]])
    assert.equal(search(rows,{...initial,term,format}).length,0);
});
test("DOCX-687 선택 영역과 겹치는 앞쪽 일치는 제외하고 안쪽에서 탐색",()=>{
  assert.deepEqual(search([row("aaaa"),row("aa")],{...initial,term:"aa",range:{at:0,start:1,end:4}}),
    [{at:0,start:1,end:3}]);
  assert.deepEqual(match("👍🏽👍🏽","?",{wild:true,range:{at:0,start:1,end:7}}),[]);
});
test("DOCX-688 겹치지 않는 변경 개수와 동일 문자열 제외, 제어 문자 거부",()=>{
  const rows=[row("aaaa AA")],hits=search(rows,{...initial,term:"aa"});
  assert.equal(hits.length,3);
  assert.equal(changes(rows,hits,"aa").length,1);
  assert.equal(changes(rows,hits,"").length,3);
  assert.throws(()=>changes(rows,hits,"\u0000"));
  assert.throws(()=>match("a".repeat(10001),"a"));
});
test("DOCX-689~690 머리글과 각주 범위 선택 및 본문만 변경",()=>{
  const rows=[row("말"),row("말","header"),row("말","note")];
  for(const header of [false,true]) for(const note of [false,true]) {
    const hits=search(rows,{...initial,term:"말",header,note});
    assert.deepEqual(hits.map(h=>h.at),[0,...header?[1]:[],...note?[2]:[]]);
    assert.equal(changes(rows,hits,"글").length,1);
  }
});
