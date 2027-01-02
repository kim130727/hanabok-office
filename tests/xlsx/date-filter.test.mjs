import test from "node:test";
import assert from "node:assert/strict";
import {strToU8,unzipSync,zipSync} from "fflate";
import {exercise} from "../../verification/office-oracle/write-xlsx-date-filter.mjs";
import {xml,base,cases,sourceBytes} from "../../verification/office-oracle/xlsx-date-filter-cases.mjs";
import {applyFilter,filterDates,visibleText} from "../../src/adapters/office/xlsxAdvancedFilter.js";
import {checkOfficeSave} from "../../src/adapters/office/officeSaveGuard.js";

const {source,first,second,copied}=await exercise();
const path=i=>"xl/worksheets/sheet"+(i+1)+".xml";
const sheet=(bytes,i)=>xml(bytes,path(i));
const filter=(i,options={},bytes=source)=>applyFilter(bytes,cases[i][0],{...base,...cases[i][1],...options});
function patch(i,change,bytes=source) {
  const parts=unzipSync(bytes),before=sheet(bytes,i),after=change(before);
  assert.notEqual(before,after);
  parts[path(i)]=strToU8(after);
  return zipSync(parts);
}
function visible(bytes,i) {
  const hidden=new Set([...sheet(bytes,i).matchAll(/<row r="(\d+)"[^>]*hidden="1"/g)].map(m=>Number(m[1])));
  assert.ok(!hidden.has(1));
  return [2,3,4,5,6,7,8].filter(n=>!hidden.has(n));
}
function verify(i) {
  for(const bytes of [first,second]) {
    assert.deepEqual(visible(bytes,i),cases[i][2]);
    assert.match(sheet(bytes,i),/<autoFilter ref="B1:D8">/);
    assert.match(sheet(bytes,i),/<filterColumn colId="1">/);
    assert.equal(sheet(bytes,i).includes('<filterColumn colId="0">'),i===7);
    assert.match(sheet(bytes,i),/filterMode="1"/);
  }
}
test("XLSX-1031 오늘 첫 시각 포함, 다음 날 0시 제외, 1904 체계",async()=>{
  verify(0);
  const out=await filter(0,{},await sourceBytes(true));
  assert.deepEqual(visible(out,0),[3,4,5]);
  const start=b=>Number(sheet(b,0).match(/type="today" val="(\d+)"/)[1]);
  assert.equal(start(first)-start(out),1462);
  assert.equal(checkOfficeSave(source,second,"xlsx"),null);
  assert.equal(sheet(source,10),sheet(second,10));
});
test("XLSX-1032 어제 필터는 자정에서 끝나고 새 기준일로 재적용",async()=>{
  verify(1);
  const tomorrow=new Date();
  tomorrow.setDate(tomorrow.getDate()+1);
  assert.deepEqual(visible(await filter(1,{mode:"reapply",asOf:tomorrow},second),1),[6]);
});
test("XLSX-1033 일요일부터 다음 일요일 전까지 연도 경계 포함",async()=>{
  verify(2);
  const out=await filter(2,{asOf:new Date(2027,0,2)});
  assert.match(sheet(out,2),/type="thisWeek" val="46383" maxVal="46390"/);
});
test("XLSX-1034 지난 달은 전년도 12월과 윤년 2월 지원",async()=>{
  verify(3);
  for (const [m,days] of [[0,31],[2,29]]) {
    const out=await filter(3,{asOf:new Date(2024,m,1)});
    const [,min,max]=sheet(out,3).match(/type="lastMonth" val="(\d+)" maxVal="(\d+)"/);
    assert.equal(Number(max)-Number(min),days);
  }
});
test("XLSX-1035 분기 시작과 다음 분기 경계",async()=>{
  verify(4);
  const out=await filter(4,{asOf:new Date(2026,11,31)});
  assert.match(sheet(out,4),/type="thisQuarter" val="46296" maxVal="46388"/);
});
test("XLSX-1036 올해 필터는 날짜처럼 보이는 문자열을 제외",async()=>{
  verify(5);
  const input=patch(5,s=>s.replace(/<c r="C3".*?<\/c>/,'<c r="C3" t="str"><v>'+new Date().getFullYear()+'-01-01</v></c>'));
  assert.deepEqual(visible(await filter(5,{},input),5),[4,5]);
});
test("XLSX-1037 연·월·일 선택, 유효하지 않은 날짜와 빈 선택 차단",async()=>{
  verify(6);
  assert.equal(filterDates(second,"Groups",{...base,mode:"dateGroup"})[0],"2024-02-29");
  for(const level of ["year","month","day"]) assert.ok(sheet(second,6).includes('dateTimeGrouping="'+level+'"'));
  for(const groups of [[],["2025-02-29"],["2024-13"],["2024-1"]])
    await assert.rejects(filter(6,{groups}),/날짜 그룹/);
});
test("XLSX-1038 재적용은 변경한 셀과 저장된 조건을 사용",async()=>{
  verify(7);
  await assert.rejects(filter(7),/고급 필터/);
  const input=patch(7,s=>s.replace(/<c r="C2".*?<\/c>/,'<c r="C2"/>'),second);
  assert.deepEqual(visible(await filter(7,{},input),7),[3,5]);
  const {first:old}=await (await import("../../verification/office-oracle/write-xlsx-filter-criteria.mjs")).exercise();
  const {cases:previous}=await import("../../verification/office-oracle/xlsx-filter-criteria-cases.mjs");
  for(const [i,[name,,expected]] of previous.entries())
    assert.deepEqual(visible(await applyFilter(old,name,{...base,mode:"reapply"}),i),expected,name);
});
test("XLSX-1039 두 열의 교집합과 독립 해제, 수동 숨김 보존",async()=>{
  verify(8);
  const input=patch(8,s=>s.replace('<row r="5"','<row r="5" hidden="1"'),second);
  const both=await filter(8,{mode:"top",amount:3},input);
  assert.deepEqual(visible(both,8),[7]);
  assert.equal(sheet(both,8).match(/<filterColumn /g).length,2);
  assert.deepEqual(visible(await filter(8,{},both),8),[2,3,7]);
  assert.deepEqual(visible(await filter(8,{key:"C"},both),8),[6,7,8]);
  await assert.rejects(filter(8,{key:"D"},both),/해당 열/);
});
test("XLSX-1040 표시 영역 복사는 숨긴 행·열을 제외하고 원본 유지",async()=>{
  verify(9);
  assert.equal(copied,"Item\tDate\tNote\r\n1\t2024-02-29\tRow 2\r\n2\t2024-12-31\tRow 3\r\n4\t2025-02-01\tRow 5\r\n6\t2026-03-10\tRow 7");
  const input=patch(9,s=>s.replace("<sheetData>",'<cols><col min="2" max="2" hidden="1"/></cols><sheetData>')
    .replace('<row r="2"','<row r="2" hidden="1"').replace(/<c r="D3".*?<\/c>/,'<c r="D3" t="str"><v>A&#9;B</v></c>'),second);
  const before=input.slice();
  assert.equal(visibleText(input,"Visible",{...base,mode:"copy"}),'Date\tNote\r\n2024-12-31\t"A\tB"\r\n2025-02-01\tRow 5\r\n2026-03-10\tRow 7');
  assert.deepEqual(input,before);
  await assert.rejects(filter(9),/복사/);
});
