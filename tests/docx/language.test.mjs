import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";

const {defaults,findings,correct,addWord,readPreferences,wordKey}=await importTsModule("src/adapters/office/docxLanguage.ts");
const {languageTag}=await importTsModule("src/adapters/office/docxTypography.ts");
const row=(value,patch={})=>({value,enabled:true,marks:[],skip:[],...patch});
const check=(rows,dictionary=[],once=[],all=[])=>findings(rows,dictionary,new Set(once),new Set(all));
const prefs={...defaults,quotes:true,capitals:true};

test("DOCX-671~672 언어 태그 표준화와 잘못된 태그 거부",()=>{
  assert.equal(languageTag(" ko-kr "),"ko-KR");
  assert.equal(languageTag("zh-hant-tw"),"zh-Hant-TW");
  for(const tag of ["","en_US","한국어","--","x < y"]) assert.throws(()=>languageTag(tag));
});
test("DOCX-673 직접·상속 제외 구간, 문서 표시와 내장 오타, URL과 전자우편",()=>{
  const input=[row("teh 표기 몇일",{skip:[{start:0,end:1}],marks:[{start:4,end:6}]}),
    row("teh",{enabled:false}),row("https://example.org/teh?adress=1 teh@example.org 일반단어")];
  const issues=check(input);
  assert.deepEqual(issues.map(i=>i.word),["표기","몇일"]);
  assert.equal(issues[1].suggestion,"며칠");
});
test("DOCX-674~675 사용자 사전의 중복·정규화·삭제와 잘못된 저장 값",()=>{
  const list=addWord([],"  Teh ");
  assert.throws(()=>addWord(list,"teh"));
  assert.throws(()=>addWord(["한글"],"한글".normalize("NFD")));
  for(const w of ["","a b","<x>","x".repeat(81)]) assert.throws(()=>addWord([],w));
  assert.equal(check([row("teh TEH")],list).length,0);
  assert.equal(check([row("teh TEH")],list.slice(1)).length,2);
  assert.deepEqual(readPreferences("{"),defaults);
  assert.deepEqual(readPreferences(JSON.stringify({dictionary:[null,"a","A","a b"],quotes:"false",capitals:true})),
    {...defaults,dictionary:["a"],capitals:true});
});
test("DOCX-676~677 같은 단어 1회와 전체 무시를 문단별로 구분",()=>{
  const input=[row("teh teh"),row("TEH 몇일")];
  const [a]=check(input);
  assert.deepEqual(check(input,[],[a.key]).map(i=>i.word),["teh","TEH","몇일"]);
  assert.deepEqual(check(input,[],[],[wordKey(a.word)]).map(i=>i.word),["몇일"]);
  assert.equal(check(input).length,4);
});
test("DOCX-678 예외 단어와 맞춤법 제외, 주소 유지",()=>{
  const p=row("iPhone. hello. world! https://example.org/foo a'bc@example.org",{skip:[{start:8,end:13}]});
  assert.equal(correct(p,{...prefs,exceptions:["iphone"]}),"iPhone. hello. World! https://example.org/foo a'bc@example.org");
  assert.equal(correct(p,{...prefs,exceptions:["iPhone"],capitals:false}),p.value);
  assert.equal(correct(row("hello.",{enabled:false}),prefs),"hello.");
});
test("DOCX-679~680 따옴표와 문장 첫 대문자, 글자 위치와 설정 독립성",()=>{
  const p=row('"hello." it\'s fine! \'ok\' 한글. next? 3.14 is a number.');
  assert.equal(correct(p,defaults),p.value);
  const value=correct(p,prefs);
  assert.equal(value,"“Hello.” It’s fine! ‘Ok’ 한글. Next? 3.14 is a number.");
  assert.equal(value.length,p.value.length);
  assert.equal(correct(row(value),prefs),value);
  assert.equal(correct(row('"a". b'),{...prefs,quotes:false}),'"A". B');
  assert.equal(correct(row('"a". b'),{...prefs,capitals:false}),"“a”. b");
});
