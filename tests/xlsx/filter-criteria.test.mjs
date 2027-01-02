import test from "node:test";
import assert from "node:assert/strict";
import {strToU8,unzipSync,zipSync} from "fflate";
import {exercise} from "../../verification/office-oracle/write-xlsx-filter-criteria.mjs";
import {xml,base,cases} from "../../verification/office-oracle/xlsx-filter-criteria-cases.mjs";
import {applyFilter,existingFilterRange,filterPlan} from "../../src/adapters/office/xlsxAdvancedFilter.js";
import {checkOfficeSave} from "../../src/adapters/office/officeSaveGuard.js";

const {source,first,second}=await exercise();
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
    assert.match(sheet(bytes,i),/<autoFilter ref="B1:D8"><filterColumn colId="1">/);
    assert.match(sheet(bytes,i),/filterMode="1"/);
  }
}
test("XLSX-1021 빈 셀만 표시하고 수동 숨김을 지우지 않음",async()=>{
  verify(0);
  assert.match(sheet(first,0),/<filters blank="1"/);
  assert.equal(existingFilterRange(second,"Blank"),"B1:D8");
  const input=patch(0,s=>s.replace('<row r="3"','<row r="3" hidden="1"'));
  const blank=await filter(0,{},input);
  assert.deepEqual(visible(blank,0),[6]);
  const other=await filter(0,{mode:"nonblank"},blank);
  assert.deepEqual(visible(other,0),[2,4,5,7,8]);
  const clear=await filter(0,{mode:"clear"},other);
  assert.deepEqual(visible(clear,0),[2,4,5,6,7,8]);
  assert.doesNotMatch(sheet(clear,0),/filterMode|filterColumn|hb:filtered/);
  assert.equal(sheet(first,10),sheet(source,10));
  assert.equal(checkOfficeSave(source,second,"xlsx"),null);
});
test("XLSX-1022 비어 있지 않은 셀에 숫자 0 포함, 생략된 행도 필터링",async()=>{
  verify(1);
  const gap=patch(1,s=>s.replace(/<row r="4".*?<\/row>/,""));
  const out=await filter(1,{},gap);
  assert.deepEqual(visible(out,1),[2,5,7,8]);
  assert.match(sheet(out,1),/<row r="4" hidden="1"\/>/);
  const cleared=await filter(1,{mode:"clear"},second);
  assert.equal(visible(cleared,1).length,7);
  assert.match(sheet(second,1),/operator="notEqual"/);
});
test("XLSX-1023 두 조건 AND와 수식 캐시 갱신",async()=>{
  verify(2);
  assert.match(sheet(second,2),/<customFilters and="1">/);
  const stale=patch(2,s=>s.replace("<v>30</v>","<v>90</v>"));
  assert.deepEqual(visible(await filter(2,{},stale),2),cases[2][2]);
  await assert.rejects(filter(2,{second:{op:"equal",value:""}}),/비교값/);
});
test("XLSX-1024 두 조건 OR, 문자열 비교와 XML 인용",async()=>{
  verify(3);
  assert.match(sheet(first,3),/<customFilters and="0">/);
  const text=await filter(3,{key:"D",first:{op:"equal",value:"row 2"},second:{op:"equal",value:'A<&"'}});
  assert.deepEqual(visible(text,3),[2]);
  assert.match(sheet(text,3),/A&lt;&amp;&quot;/);
});
test("XLSX-1025 상위 N 경계의 동점 모두 포함",async()=>{
  verify(4);
  assert.match(sheet(first,4),/<top10 top="1" percent="0" val="2" filterVal="50"/);
  assert.deepEqual(visible(await filter(4,{amount:1}),4),[8]);
  await assert.rejects(filter(4,{amount:0}),/정수/);
  await assert.rejects(filter(4,{key:"D"}),/숫자/);
});
test("XLSX-1026 하위 N 필터와 잘못된 범위 차단",async()=>{
  verify(5);
  assert.match(sheet(second,5),/<top10 top="0".*?filterVal="20"/);
  await assert.rejects(filter(5,{key:"A"}),/범위 밖/);
  await assert.rejects(filter(5,{range:"A1:A4097"}),/4,096/);
  assert.throws(()=>filterPlan({...base,range:"B1:D1",mode:"blank"}),/머리글/);
});
test("XLSX-1027 상위 백분율 내림, 최소 한 항목과 100% 경계",async()=>{
  verify(6);
  assert.match(sheet(second,6),/percent="1" val="25" filterVal="60"/);
  assert.deepEqual(visible(await filter(6,{amount:1}),6),[8]);
  assert.equal(visible(await filter(6,{amount:100}),6).length,7);
  await assert.rejects(filter(6,{amount:101}),/정수/);
});
test("XLSX-1028 평균 초과는 평균과 같은 숫자를 제외",async()=>{
  verify(7);
  assert.match(sheet(second,7),/type="aboveAverage"/);
  const equal=patch(7,s=>s.replace("<v>10</v>","<v>30</v>"));
  assert.deepEqual(visible(await filter(7,{},equal),7),[6,7,8]);
});
test("XLSX-1029 단색 필터와 차등 서식 재사용, 정렬 상태 보존",async()=>{
  verify(8);
  assert.match(sheet(second,8),/<colorFilter cellColor="1" dxfId="0"/);
  const again=await filter(8,{},second);
  assert.match(xml(again,"xl/styles.xml"),/<dxfs count="1">.*patternType="solid"><fgColor rgb="FF43B592"/);
  await assert.rejects(filter(8,{sample:"C2"}),/단색/);
  await assert.rejects(filter(8,{sample:"B3"}),/기준 셀/);
  const sorted=patch(8,s=>s.replace("</sheetData>",'</sheetData><autoFilter ref="B1:D8"><sortState ref="B2:D8"><sortCondition ref="C2:C8"/></sortState></autoFilter>'));
  assert.match(sheet(await filter(8,{},sorted),8),/<sortState ref="B2:D8">/);
});
test("XLSX-1030 아이콘 집합, 기존 조건·보호·병합 차단",async()=>{
  verify(9);
  assert.match(sheet(second,9),/iconFilter iconSet="3Arrows" iconId="2"/);
  assert.match(sheet(second,9),/conditionalFormatting sqref="C2:C8"/);
  await assert.rejects(filter(8,{mode:"icon"}),/아이콘/);
  for (const [block,reason] of [
    ['<autoFilter ref="B1:D8"><filterColumn colId="0"><filters blank="1"/></filterColumn></autoFilter>',/다른 필터/],
    ['<sheetProtection sheet="1"/>',/보호/],
    ['<mergeCells count="1"><mergeCell ref="B2:B3"/></mergeCells>',/병합/]
  ]) {
    const input=patch(9,s=>s.replace("</sheetData>","</sheetData>"+block));
    await assert.rejects(filter(9,{},input),reason);
  }
});
