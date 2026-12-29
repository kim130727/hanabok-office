import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";

const {autoFields,initial,literal,parseAuto,quoted,headingText}=await importTsModule("src/adapters/office/docxAutoFields.ts");

test("DOCX-541~550 열 가지 명령 연결과 속성·필드 코드 구분",()=>{
  assert.deepEqual(Object.values(autoFields).map(v=>v[1]),Array.from({length:10},(_,i)=>"docx."+(541+i)));
  assert.equal(parseAuto(' DOCPROPERTY "담당 부서" ').input,"담당 부서");
  for(const s of ["",'"',"\n","a\\b","A".repeat(256)]) assert.throws(()=>quoted(s));
});
test("DOCX-542 IF 숫자 비교, 대소문자, 참·거짓 결과와 지원 범위",()=>{
  const d={...initial("IF"),left:"-2.5",right:"10"};
  for (const [op,value] of [["<","예"],["<=","예"],[">","아니요"],[">=","아니요"],["=","아니요"],["<>","예"]]) {
    const r=literal({...d,op});
    assert.equal(r.value,value);
    assert.equal(literal(parseAuto(r.instruction)).value,value);
  }
  assert.equal(literal({...d,left:"ABC",right:"abc"}).value,"예");
  assert.throws(()=>literal({...d,right:"a",op:"<"}));
  assert.throws(()=>literal({...d,right:"*"}));
  assert.throws(()=>literal({...d,left:"1234567890123456"}));
});
test("DOCX-543,545 순번 재시작과 NumberDefault 목록의 첫 단계",()=>{
  const seq={...initial("SEQ","Figure"),start:"12"};
  assert.equal(literal(seq).instruction,"SEQ Figure \\r 12");
  assert.equal(literal(parseAuto("LISTNUM NumberDefault \\l 1 \\s 3")).value,"3)");
  for(const start of ["0","-1","1.1","32768"]) assert.throws(()=>literal({...seq,start}));
  assert.throws(()=>literal({...seq,input:"Bad Name"}));
});
test("DOCX-544 가장 가까운 앞 제목과 앞 제목이 없을 때의 다음 제목",()=>{
  const rows=[{at:1,name:"Heading 1",value:"처음"},{at:4,name:"Heading 1",value:"다음"}];
  for(const [i,result] of [[0,"처음"],[3,"처음"],[5,"다음"]]) assert.equal(headingText(rows,i,"Heading 1"),result);
  assert.throws(()=>headingText(rows,1,"Heading 1"));
  assert.throws(()=>headingText(rows,2,"Heading 2"));
});
test("DOCX-546~549 지원 범위만 해석하고 기존 추가 옵션 보호",()=>{
  assert.equal(parseAuto(" NumChars ").kind,"NUMCHARS");
  assert.equal(parseAuto("NUMWORDS").kind,"NUMWORDS");
  assert.equal(literal(parseAuto('QUOTE "가 & 나"')).value,"가 & 나");
  assert.equal(parseAuto('HYPERLINK "https://example.org/"').input,"https://example.org/");
  for(const s of ["NUMCHARS \\* Roman","REF X","QUOTE x",'IF 1 = 1 "Y" "N" \\* Upper',"SEQ Figure","=SUM(LEFT)"])
    assert.equal(parseAuto(s),undefined);
});
test("DOCX-550 표 수식의 지정 범위와 순환 참조",async()=>{
  const {calculate}=await importTsModule("src/adapters/office/docxTableData.ts");
  const data=[[{text:"3"},{text:"5"},{text:"",formula:"=SUM(LEFT)"}]];
  assert.equal(calculate(data).get("C1"),"8");
  data[0][2].formula="=AVERAGE(A1:B1)";
  assert.equal(calculate(data).get("C1"),"4");
  data[0][2].formula="=SUM(A1:C1)";
  assert.throws(()=>calculate(data),/순환/);
});
