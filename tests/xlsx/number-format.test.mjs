import {numberCode} from "../../src/adapters/office/xlsxNumberFormat.js";
import test from "node:test";
import assert from "node:assert/strict";
import {unzipSync,strToU8,zipSync} from "fflate";
import {exercise} from "../../verification/office-oracle/write-xlsx-number-format.mjs";
import {styles,xml,samples} from "../../verification/office-oracle/xlsx-number-format-cases.mjs";
import {editStyle,inspectStyle} from "../../src/adapters/office/xlsxCellStyle.js";
import {checkOfficeSave} from "../../src/adapters/office/officeSaveGuard.js";

const {source,first,second}=await exercise();
const info=(bytes,address="A1")=>inspectStyle(bytes,"Data",address);
const data="xl/worksheets/sheet1.xml",archive="xl/worksheets/sheet2.xml";
function patch(bytes,path,fn) {
  const parts=unzipSync(bytes),before=xml(bytes,path),next=fn(before);
  assert.notEqual(next,before);
  parts[path]=strToU8(next);
  return zipSync(parts);
}
const set=(bytes,range,numberFormat)=>editStyle(bytes,"Data",range,{numberFormat});
test("XLSX-971 음수 괄호, 기존 서식과 수식 유지 및 형식 재사용",()=>{
  assert.equal(info(first).formatCode,"#,##0.00;(#,##0.00);0.00;@");
  assert.equal(info(second).font,"Arial");
  assert.equal(info(second).numFmtId,info(second,"B2").numFmtId);
  assert.equal(set(first,"A1",samples[0][2]),first);
  assert.match(xml(first,data),/<f>B1\*2<\/f><v>20<\/v>/);
  assert.match(xml(second,data),/<f>B1\*2<\/f><v>30<\/v>/);
  assert.equal(checkOfficeSave(source,second,"xlsx"),null);
});
test("XLSX-972 음수 빨간색은 서식의 두 번째 구역만 변경",()=>{
  assert.equal(info(second,"A2").formatCode.split(";")[1],"[Red]-#,##0.00");
  assert.equal(xml(first,archive),xml(source,archive));
  assert.equal(inspectStyle(second,"Archive","A1").formatCode,'0.00" kg"');
  assert.equal(xml(first).match(/<fonts\b.*?<\/fonts>/)[0],xml(source).match(/<fonts\b.*?<\/fonts>/)[0]);
});
test("XLSX-973 0 표시를 숨겨도 원래 숫자와 공유 서식 유지",()=>{
  assert.equal(info(second,"A3").formatCode.split(";")[2],"");
  assert.match(xml(first,data),/<c r="A3"[^>]*><v>0<\/v>/);
  const blank=set(source,"D12:E13",{kind:"hideZero"});
  assert.equal(info(blank,"D12").numFmtId,info(blank,"E13").numFmtId);
  assert.match(xml(blank,data),/dimension ref="A1:E13"/);
});
test("XLSX-974 텍스트 접두사 XML 이스케이프와 형식 주입 방지",()=>{
  assert.equal(info(second,"A4").formatCode,'General;General;General;"ID & < "@');
  assert.match(xml(first),/&quot;ID &amp; &lt; &quot;@/);
  assert.equal(xml(source,"xl/sharedStrings.xml"),xml(first,"xl/sharedStrings.xml"));
  for(const prefix of ["",'"@;[Red]',"a\n","_x000D_","a".repeat(33)])
    assert.throws(()=>set(source,"A4",{kind:"prefix",prefix}),/접두사/);
});
test("XLSX-975 선택 소수 자릿수는 표시만 반올림",()=>{
  assert.equal(info(second,"A5").formatCode,"#,##0.###");
  assert.match(xml(second,data),/<v>12.3401<\/v>/);
  for(const places of [0,13,1.2]) assert.throws(()=>numberCode({kind:"optional",places}),/정수/);
});
test("XLSX-976 유효 숫자 1~15자리 지수 표현",()=>{
  assert.equal(info(second,"A6").formatCode,"0.00E+00");
  assert.equal(numberCode({kind:"significant",digits:1}),"0E+00");
  assert.equal(numberCode({kind:"significant",digits:15}),"0."+"0".repeat(14)+"E+00");
  assert.throws(()=>numberCode({kind:"significant",digits:16}),/정수/);
});
test("XLSX-977 고정 분모 분수와 지원 범위",()=>{
  assert.equal(info(second,"A7").formatCode,"# ?/8");
  assert.equal(numberCode({kind:"fraction",denominator:16}),"# ??/16");
  for(const denominator of [1,1000,3.5]) assert.throws(()=>numberCode({kind:"fraction",denominator}),/정수/);
});
test("XLSX-978 조건부 숫자 형식은 참·거짓 셀에 동일 코드를 연결",()=>{
  assert.equal(info(first,"A8").numFmtId,info(first,"B8").numFmtId);
  assert.match(info(second,"A8").formatCode,/\[Blue\]\[>=100\].*\[Red\]\[<100\]/);
  assert.throws(()=>numberCode({kind:"condition",threshold:"1];@"}),/정수/);
  assert.throws(()=>set(source,"A8",{kind:"custom"}),/숫자 형식/);
});
test("XLSX-979 로캘별 날짜 코드와 일련번호 보존",()=>{
  for (const [i,col] of ["A","B","C"].entries()) {
    assert.ok(info(second,col+"9").formatCode.startsWith("[$-"+["409","412","411"][i]+"]"));
  }
  assert.equal(xml(first,data).match(/<v>45292<\/v>/g).length,3);
  assert.throws(()=>numberCode({kind:"date",locale:"bad"}),/언어/);
});
test("XLSX-980 경과 시간, 누락·빈 형식 표 생성과 드문드문 배정된 ID",()=>{
  assert.equal(info(second,"A10").formatCode,"[h]:mm:ss");
  for(const group of ["",'<numFmts count="0"/>','<numFmts></numFmts>']) {
    const fixture=patch(source,styles,s=>s.replace(/<numFmts\b.*?<\/numFmts>/,group).replaceAll('numFmtId="164"','numFmtId="0"'));
    const changed=set(fixture,"A10",{kind:"elapsed"});
    assert.equal(info(changed,"A10").numFmtId,164);
    assert.match(xml(changed),/<numFmts count="1">.*?<\/numFmts><fonts/);
  }
  const sparse=patch(source,styles,s=>s.replaceAll('numFmtId="164"','numFmtId="199"'));
  assert.equal(info(set(sparse,"A1",{kind:"elapsed"})).numFmtId,164);
  const invalid=patch(source,styles,s=>s.replace('<numFmts count="1">','<numFmts count="2">'));
  assert.throws(()=>set(invalid,"A1",{kind:"elapsed"}),/개수/);
});
