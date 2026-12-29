import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";

const {rule,marker,recipients,groups,render,formatValue}=await importTsModule("src/adapters/office/docxMailMerge.ts");
const list=recipients([["성명","금액","날짜"],["가","0","2024-02-29"],["나","", ""],[],["다","1,200","2026/01/01"]]);
const options={formats:new Map(),blank:"미정"};
test("DOCX-611~612 제목 중복과 누락, 행 번호 보존",()=>{
  for (const rows of [[["A","a"]],[[""],["가"]],[["a"],["b","c"]],[["a"]]]) assert.throws(()=>recipients(rows));
  assert.deepEqual(list.records.map(r=>r.row),[2,3,5]);
  assert.throws(()=>render([marker("없는 열")],list.headers,list.records,options),/없는 열/);
});
test("DOCX-613 공백과 숫자 0 구분",()=>{
  const rules=[marker("금액"),rule("NEXT"),rule("MERGEFIELD 금액")];
  assert.deepEqual(render(rules,list.headers,list.records,options),["0","","미정"]);
});
test("DOCX-614~615 숫자·날짜 스위치와 열별 지정",()=>{
  const rules=[rule('MERGEFIELD "금액" \\# "#,##0.00" \\* MERGEFORMAT'),rule('MERGEFIELD 날짜 \\@ "yyyy년 M월 d일"')];
  assert.deepEqual(render(rules,list.headers,list.records,options),["0.00","2024년 2월 29일"]);
  assert.deepEqual(render(rules,list.headers,list.records.slice(2),{...options,formats:new Map([["날짜","yyyy.MM.dd"]])}),["1,200.00","2026.01.01"]);
  assert.throws(()=>formatValue("2025-02-29","yyyy-MM-dd"));
  assert.throws(()=>formatValue("12,34","#,##0"));
  assert.throws(()=>rule('MERGEFIELD 이름 \\b "님"'));
});
test("DOCX-616 IF 비교는 원래 값을 사용한다",()=>{
  const rules=[marker('IF 금액 >= 100 "대상" "일반"'),rule('IF "금액" = "" "없음" "있음"')];
  assert.deepEqual(render(rules,list.headers,list.records.slice(2),options),["대상","있음"]);
  assert.deepEqual(render(rules,list.headers,list.records.slice(1),options),["일반","없음"]);
  assert.throws(()=>rule("NEXTIF x"));
});
test("DOCX-617~620 제외 후 NEXT 묶음과 마지막 빈 자리",()=>{
  const rules=[marker("성명"),marker("NEXT"),marker("성명")];
  const filtered=groups(list.records,new Set([3]),2);
  assert.equal(filtered.length,1);
  assert.deepEqual(render(rules,list.headers,filtered[0],options),["가","","다"]);
  assert.deepEqual(render(rules,list.headers,groups(list.records,new Set(),2)[1],options),["다","",""]);
  assert.deepEqual(groups(list.records,new Set([2,3,5]),1),[]);
});
