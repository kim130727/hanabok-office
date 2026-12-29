import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";

const {defaults,instruction,readInstruction,generate,manualRows}=await importTsModule("src/adapters/office/docxToc.ts");
const draft={...defaults(),target:-1,before:0,only:0,manual:""};
const p=(level,label,style="",sequences=[])=>({level,label,style,sequences,page:"2"});
const items=[p(1,"서론"),p(2,"개요"),p(4,"생략"),p(0,"안내","사용자 제목"),p(0,"표 1","",["Table"])];

test("DOCX-551~554 수준과 사용자 스타일, 채움선, 쪽번호 옵션 왕복",()=>{
  const d={...draft,styles:[{name:"사용자 제목",level:3}],numbers:false};
  const {code,rows}=generate(d,items,[]);
  assert.equal(code,'TOC \\o "1-3" \\u \\t "사용자 제목,3" \\n');
  assert.equal(instruction(readInstruction(code)),code);
  assert.deepEqual(rows.map(r=>[r.level,r.page]),[[1,""],[2,""],[3,""]]);
  assert.throws(()=>instruction({...d,styles:[...d.styles,...d.styles]}));
  assert.throws(()=>instruction({...d,styles:[{name:'invalid"',level:1}]}));
  assert.throws(()=>instruction({...d,leader:"unknown"}));
});
test("DOCX-555 수준별 들여쓰기와 글자 크기 제한",()=>{
  const formats=defaults().formats;
  formats[1].indent=-1;
  assert.throws(()=>generate({...draft,formats},items,[]));
  formats[1].indent=20;formats[1].size=37;
  assert.throws(()=>generate({...draft,formats},items,[]));
});
test("DOCX-556~558 일부 수준 추가·삭제 시 나머지 보존과 구조 충돌 차단",()=>{
  const old=[p(1,"원래 제목"),p(2,"원래 소제목")],d={...draft,only:2,target:0};
  const next=generate(d,[...items,p(2,"추가")],old);
  assert.deepEqual(next.rows.map(r=>[r.label,r.keep]),[["원래 제목",0],["개요",-1],["추가",-1]]);
  assert.equal(generate(d,[items[0]],old).rows.length,1);
  assert.throws(()=>generate(d,items.slice(1),old),/전체 갱신/);
  assert.equal(generate({...d,only:0},items,old).rows[0].label,"서론");
});
test("DOCX-559 지정한 SEQ만 표 목차에 포함",()=>{
  const {rows,code}=generate({...draft,mode:"tables"},[...items,p(0,"그림 1","",["Figure"])],[]);
  assert.equal(code,'TOC \\c "Table"');
  assert.equal(readInstruction(code).caption,"Table");
  assert.deepEqual(rows.map(r=>r.label),["표 1"]);
  assert.throws(()=>generate({...draft,mode:"tables",caption:"없음"},items,[]));
});
test("DOCX-560 수동 목차 수준과 쪽번호 입력 검증",()=>{
  assert.deepEqual(manualRows("1 | 시작 | i\n2 | 참고 | "),[{level:1,label:"시작",page:"i"},{level:2,label:"참고",page:""}]);
  for(const line of ["0|제목|1","1||1","1|제목","10|끝|1"]) assert.throws(()=>manualRows(line));
  assert.throws(()=>readInstruction('TOC \\f T'));
});
