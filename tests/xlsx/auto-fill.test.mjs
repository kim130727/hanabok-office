import test from "node:test";
import assert from "node:assert/strict";
import {unzipSync,strToU8,zipSync} from "fflate";
import {exercise} from "../../verification/office-oracle/write-xlsx-auto-fill.mjs";
import {xml} from "../../verification/office-oracle/xlsx-auto-fill-cases.mjs";
import {fillPlan,autoFill} from "../../src/adapters/office/xlsxAutoFill.js";
import {inspectStyle} from "../../src/adapters/office/xlsxCellStyle.js";
import {checkOfficeSave} from "../../src/adapters/office/officeSaveGuard.js";

const {source,first,second}=await exercise();
const path="xl/worksheets/sheet1.xml",sheet=b=>xml(b,path);
const fill=(mode,range,end,options={},bytes=source)=>autoFill(bytes,"Data",{mode,source:range,end,...options});
function cell(bytes,ref) {
  return sheet(bytes).match(new RegExp('<c r="'+ref+'"[^>]*>.*?</c>'))?.[0]??"";
}
function patch(fn) {
  const parts=unzipSync(source),before=sheet(source),after=fn(before);
  assert.notEqual(before,after);
  parts[path]=strToU8(after);
  return zipSync(parts);
}

const value=(bytes,ref)=>cell(bytes,ref).match(/<v>(.*?)<\/v>/)?.[1];

test("XLSX-1001 원본 수식 재계산, 값만 반복하고 대상 표시 형식 보존",async()=>{
  for (const bytes of [first,second]) {
    assert.equal(value(bytes,"A2"),"16");
    assert.doesNotMatch(cell(bytes,"A3"),/<f>/);
    assert.equal(inspectStyle(bytes,"Data","A2").numFmtId,2);
  }
  const stale=patch(s=>s.replace("<v>16</v>","<v>23</v>"));
  assert.equal(value(await fill("values","A1","A3",{},stale),"A2"),"16");
  assert.equal(checkOfficeSave(source,second,"xlsx"),null);
  await assert.rejects(fill("values","A1","A4097"),/4,096/);
  await assert.rejects(fill("values","A1","B3"),/같은 행/);
  const locked=patch(s=>s.replace("</sheetData>",'</sheetData><sheetProtection sheet="1"/>'));
  await assert.rejects(fill("values","A1","A3",{},locked),/보호/);
});
test("XLSX-1002 서식만 반복하고 대상 값·수식과 빈 셀 유지",async()=>{
  assert.equal(value(first,"B2"),"11");
  assert.match(cell(second,"B3"),/<f>B2\+4<\/f><v>25<\/v>/);
  assert.equal(inspectStyle(second,"Data","B3").formatCode,'0.0" kg"');
  const tiled=await fill("formats","A1:B1","E1");
  assert.equal(value(tiled,"D1"),"0");
  assert.equal(inspectStyle(tiled,"Data","D1").formatCode,'0.0" kg"');
  const blank=await fill("formats","B1","B4");
  assert.doesNotMatch(cell(blank,"B4"),/<v>/);
});
test("XLSX-1003 서식을 제외한 상대 참조 이동, 등차 패턴 및 역방향",async()=>{
  assert.match(cell(first,"C2"),/<f>B2\+\$B\$1<\/f><v>19<\/v>/);
  assert.equal(value(second,"C2"),"29");
  assert.equal(inspectStyle(second,"Data","C2").formatCode,"0.000");
  assert.equal(value(second,"K4"),"11");
  const backwards=await fill("extend","K3:K4","K1",{},first);
  assert.equal(value(backwards,"K1"),"2");
  const merged=patch(s=>s.replace("</sheetData>",'</sheetData><mergeCells count="1"><mergeCell ref="C2:D2"/></mergeCells>'));
  await assert.rejects(fill("extend","C1","C3",{},merged),/병합/);
});
test("XLSX-1004 사용자 목록 순환, 특수 문자를 텍스트로 저장",async()=>{
  assert.match(cell(second,"D2"),/<t>완료<\/t>/);
  assert.match(cell(second,"D4"),/<t>검토<\/t>/);
  const data=await fill("custom","D1","F1",{list:"검토\n=A1\nA&B<OK>"});
  assert.match(cell(data,"E1"),/<t>=A1<\/t>/);
  assert.match(cell(data,"F1"),/A&amp;B&lt;OK&gt;/);
  await assert.rejects(fill("custom","D1","D2",{list:"검토,검토"}),/서로 다른/);
  await assert.rejects(fill("custom","D1","D2",{list:"가,나"}),/목록/);
});
test("XLSX-1005 요일 순환과 역방향 영문 요일",async()=>{
  assert.match(cell(first,"E2"),/일요일/);
  assert.match(cell(second,"E3"),/월요일/);
  const inline=patch(s=>s.replace(/<c r="E1".*?<\/c>/,'<c r="E1" t="inlineStr"><is><t>Mon</t></is></c>'));
  assert.match(cell(await fill("days","E1","C1",{},inline),"D1"),/Sun/);
});
test("XLSX-1006 월 이름의 연말 순환 및 잘못된 원본 거부",async()=>{
  assert.match(cell(second,"F2"),/<t>1월<\/t>/);
  assert.match(cell(second,"F3"),/<t>2월<\/t>/);
  await assert.rejects(fill("months","E1","E3"),/목록/);
});
test("XLSX-1007 숫자 분기는 숫자로 유지하고 4 다음은 1",async()=>{
  assert.equal(value(second,"G2"),"1");
  assert.equal(value(second,"G3"),"2");
  const reverse=await fill("quarters","G1","C1");
  assert.equal(value(reverse,"F1"),"3");
  assert.equal(value(reverse,"C1"),"4");
});
test("XLSX-1008 증가율을 매 단계에 적용하고 종속 수식 갱신",async()=>{
  assert.equal(value(second,"H3"),"121");
  assert.equal(value(second,"L1"),"331");
  assert.equal(value(await fill("growth","H1","H3",{rate:-10}),"H3"),"81");
  await assert.rejects(fill("growth","H1","H2",{rate:Infinity}),/증가율/);
  await assert.rejects(fill("growth","H1","H3",{rate:1e250}),/숫자 범위/);
});
test("XLSX-1009 금요일 다음 월요일, 시각 보존 및 1904 날짜 체계",async()=>{
  assert.equal(value(second,"I2"),"45299.5");
  assert.equal(value(second,"I3"),"45300.5");
  const parts=unzipSync(patch(s=>s.replace("45296.5","0.5")));
  const path="xl/workbook.xml";
  parts[path]=strToU8(xml(source,path).replace("<workbookPr ",'<workbookPr date1904="1" '));
  assert.equal(value(await fill("workdays","I1","I2",{},zipSync(parts)),"I2"),"3.5");
});
test("XLSX-1010 중간값만 채우고 양 끝과 다른 시트 보존",async()=>{
  assert.deepEqual([1,2,3,4,5].map(i=>value(second,"J"+i)),["10","15","20","25","30"]);
  const request={mode:"interpolate",source:"J5",end:"J1"};
  assert.equal(fillPlan(request).target.a1,"J2:J4");
  assert.equal(value(await autoFill(source,"Data",request),"J3"),"20");
  await assert.rejects(fill("interpolate","J1","J2"),/사이에/);
  await assert.rejects(fill("interpolate","J1","J4"),/숫자/);
  assert.equal(xml(second,"xl/worksheets/sheet2.xml"),xml(source,"xl/worksheets/sheet2.xml"));
});
