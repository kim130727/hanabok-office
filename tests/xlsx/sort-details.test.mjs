import test from "node:test";
import assert from "node:assert/strict";
import {strToU8,unzipSync,zipSync} from "fflate";
import {exercise} from "../../verification/office-oracle/write-xlsx-sort-details.mjs";
import {xml,base,cases} from "../../verification/office-oracle/xlsx-sort-details-cases.mjs";
import {sortDetails,sortPlan} from "../../src/adapters/office/xlsxSortDetails.js";
import {checkOfficeSave} from "../../src/adapters/office/officeSaveGuard.js";

const {source,first,second}=await exercise();
const path=i=>"xl/worksheets/sheet"+(i+1)+".xml";
const sheet=(bytes,i)=>xml(bytes,path(i));
const sort=(i,options={},bytes=source)=>sortDetails(bytes,""+cases[i][0],{...base,...cases[i][1],...options});
function patch(i,update) {
  const parts=unzipSync(source),before=sheet(source,i),after=update(before);
  assert.notEqual(before,after);
  parts[path(i)]=strToU8(after);
  return zipSync(parts);
}
function ids(bytes,i) {
  const data=sheet(bytes,i);
  return (i===4?["B2","C2","D2","E2","F2"]:["B2","B3","B4","B5","B6"]).map(ref=>
    Number(data.match(new RegExp('<c r="'+ref+'"[^>]*><v>(\\d+)</v>'))?.[1]));
}
function verify(i) {
  for (const bytes of [first,second]) {
    assert.deepEqual(ids(bytes,i),cases[i][2]);
    assert.match(sheet(bytes,i),i===4?/<col min="4"[^>]*hidden="1"/:/<row r="4"[^>]*hidden="1"/);
    assert.match(sheet(bytes,i),i===4?/<sortCondition ref="B1:F1"/:/<sortCondition ref="A2:A6"/);
  }
}

test("XLSX-1011 셀 색 우선, 필터 및 숨김 행 유지, 이동한 수식 재계산",async()=>{
  verify(0);
  assert.match(sheet(first,0),/<autoFilter ref="A1:C6"><sortState[^>]*><sortCondition[^>]*sortBy="cellColor" dxfId="0"/);
  assert.match(sheet(first,0),/<f>B2\*10\+\$E\$1<\/f><v>21<\/v>/);
  assert.match(sheet(second,0),/<f>B2\*10\+\$E\$1<\/f><v>25<\/v>/);
  assert.match(xml(second,"xl/styles.xml"),/bgColor rgb="FFFF8080"/);
  const again=await sort(0,{sample:"A2",descending:true},second);
  assert.deepEqual(ids(again,0),[1,5,3,2,4]);
  assert.equal((sheet(again,0).match(/<sortState /g)??[]).length,1);
  assert.match(xml(again,"xl/styles.xml"),/<dxfs count="2">/);
  await assert.rejects(sort(0,{range:"A1:B6"}),/필터/);
  assert.equal(checkOfficeSave(source,second,"xlsx"),null);
});
test("XLSX-1012 글자색을 따르고 기준 셀에 색이 없으면 중단",async()=>{
  verify(1);
  assert.match(sheet(second,1),/sortBy="fontColor" dxfId="1"/);
  assert.match(xml(first,"xl/styles.xml"),/color rgb="FF0066CC"/);
  await assert.rejects(sort(1,{sample:"B3"}),/기준 셀/);
  await assert.rejects(sort(0,{sample:"A2"}),/RGB/);
});
test("XLSX-1013 아이콘 경곗값과 역순 아이콘 번호 및 규칙 보존",async()=>{
  verify(2);
  assert.match(sheet(second,2),/iconSet="3Arrows" iconId="2"/);
  assert.match(sheet(second,2),/<conditionalFormatting sqref="A2:A6">/);
  const reversed=patch(2,s=>s.replace('<iconSet iconSet=', '<iconSet reverse="1" iconSet='));
  const out=await sort(2,{},reversed);
  assert.match(sheet(out,2),/iconSet="3Arrows" iconId="0"/);
  assert.deepEqual(ids(out,2),cases[2][2]);
  await assert.rejects(sort(1,{by:"icon"}),/아이콘/);
});
test("XLSX-1014 사용자 지정 목록, 같은 값의 원래 순서 보존",async()=>{
  verify(3);
  assert.match(sheet(second,3),/customList="높음,보통,낮음"/);
  assert.deepEqual(ids(await sort(3,{descending:true}),3),[1,4,3,2,5]);
  await assert.rejects(sort(3,{list:"a,A"}),/서로 다른/);
});
test("XLSX-1015 왼쪽에서 오른쪽, 첫 열과 숨긴 열 고정",async()=>{
  verify(4);
  assert.match(sheet(second,4),/<sortState ref="B1:F2" columnSort="1"/);
  assert.deepEqual(ids(await sort(4,{descending:true}),4),[5,1,3,4,2]);
  await assert.rejects(sort(4,{key:"3"}),/범위 밖/);
});
test("XLSX-1016 대소문자 구분 시 대문자 우선, 무시하면 동률 유지",async()=>{
  verify(5);
  assert.match(sheet(second,5),/caseSensitive="1"/);
  assert.deepEqual(ids(await sort(5,{caseSensitive:false}),5),[2,4,3,1,5]);
});
test("XLSX-1017 숫자처럼 보이는 문자열의 비교만 바꾸고 타입은 보존",async()=>{
  verify(6);
  assert.match(sheet(first,6),/<c r="A6"[^>]*t="s"/);
  assert.deepEqual(ids(await sort(6,{numericText:false}),6),[5,2,3,1,4]);
});
test("XLSX-1018 빈 셀의 앞뒤 배치와 전체 레코드 이동",async()=>{
  verify(7);
  assert.deepEqual(ids(await sort(7,{blanksFirst:false,descending:true}),7),[1,4,3,2,5]);
});
test("XLSX-1019 오류값 순서와 오류 유형 유지",async()=>{
  verify(8);
  assert.match(sheet(second,8),/<c r="A2"[^>]*t="e"[^>]*><v>#N\/A<\/v>/);
  assert.deepEqual(ids(await sort(8,{errorsFirst:false}),8),[4,1,3,2,5]);
});
test("XLSX-1020 병합 일부 교차, 보호, 크기 초과 거부와 다른 시트 보존",async()=>{
  assert.equal(sheet(second,9),sheet(source,9));
  const before=source.slice();
  await assert.rejects(sortDetails(source,"Merged",{...base,range:"A3:C6"}),/병합/);
  assert.deepEqual(source,before);
  const locked=patch(0,s=>s.replace("</sheetData>",'</sheetData><sheetProtection sheet="1"/>'));
  await assert.rejects(sort(0,{},locked),/보호/);
  assert.throws(()=>sortPlan({...base,range:"A1:A4097"}),/4,096/);
});
