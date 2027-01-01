import {editMerge,mergeInfo} from "../../src/adapters/office/xlsxMerge.js";
import test from "node:test";
import assert from "node:assert/strict";
import {unzipSync,strToU8,zipSync} from "fflate";
import {exercise} from "../../verification/office-oracle/write-xlsx-alignment.mjs";
import {styles,xml,center,distributed} from "../../verification/office-oracle/xlsx-alignment-cases.mjs";
import {editStyle,inspectStyle} from "../../src/adapters/office/xlsxCellStyle.js";
import {checkOfficeSave} from "../../src/adapters/office/officeSaveGuard.js";

const {source,single,copied,first,second}=await exercise();
const info=(bytes,address="A1")=>inspectStyle(bytes,"Data",address);
const data="xl/worksheets/sheet1.xml",archive="xl/worksheets/sheet2.xml";
function patch(bytes,path,fn) {
  const parts=unzipSync(bytes),before=xml(bytes,path),next=fn(before);
  assert.notEqual(next,before);
  parts[path]=strToU8(next);
  return zipSync(parts);
}
const merge=(bytes,range,action="merge",destination)=>editMerge(bytes,"Data",range,{action,destination});
const state=(bytes,range)=>mergeInfo(bytes,"Data",range);
test("XLSX-961 선택 영역 가운데 맞춤은 셀을 병합하지 않는다",()=>{
  for (const bytes of [first,second]) {
    for (const cell of ["A1","B1","C1"]) assert.equal(info(bytes,cell).horizontal,center.horizontal);
    assert.equal(state(bytes,"A1:C1").merged,"");
    assert.equal(checkOfficeSave(source,bytes,"xlsx"),null);
  }
});
test("XLSX-962 양쪽 맞춤과 일반 맞춤 복원",()=>{
  assert.equal(info(second,"A2").horizontal,"justify");
  const reset=editStyle(second,"Data","A2",{horizontal:"general"});
  assert.equal(info(reset,"A2").horizontal,"general");
  assert.throws(()=>editStyle(reset,"Data","A2",{horizontal:"bad"}),/가로/);
});
test("XLSX-963 분산 맞춤을 반복해도 스타일 재사용",()=>{
  assert.equal(info(second,"B2").horizontal,"distributed");
  assert.equal(editStyle(first,"Data","B2",distributed),first);
});
test("XLSX-964 축소 맞춤은 줄 바꿈을 끄며 원문 유지",()=>{
  assert.equal(info(second,"C2").shrinkToFit,true);
  assert.match(xml(first),/wrapText="0" shrinkToFit="1"/);
  assert.equal(info(editStyle(second,"Data","C2",{shrinkToFit:false}),"C2").shrinkToFit,false);
  assert.throws(()=>editStyle(first,"Data","A1",{shrinkToFit:"true"}),/축소/);
});
test("XLSX-965 세로 분산과 기존 가로 맞춤 유지",()=>{
  assert.equal(info(second,"D2").vertical,"distributed");
  assert.equal(info(second,"B2").vertical,"distributed");
  assert.equal(info(second,"D2").horizontal,"general");
});
test("XLSX-966 읽기 방향 문맥, 왼쪽, 오른쪽과 오류 검사",()=>{
  assert.equal(info(second,"E2").readingOrder,2);
  for (const readingOrder of [0,1]) assert.equal(info(editStyle(first,"Data","E2",{readingOrder}),"E2").readingOrder,readingOrder);
  assert.throws(()=>editStyle(first,"Data","E2",{readingOrder:3}),/방향/);
});
test("XLSX-967 여러 값, 수식, 왼쪽 위 밖에만 값이 있는 병합 차단",async()=>{
  for (const range of ["A2:B2","B3:C3","F5:G5"]) {
    assert.match(state(first,range).warning,/데이터 손실/);
    await assert.rejects(merge(source,range),/데이터 손실/);
  }
  const locked=patch(source,data,s=>s.replace("</sheetData>",'</sheetData><sheetProtection sheet="1"/>'));
  await assert.rejects(merge(locked,"G5:H6"),/보호/);
});
test("XLSX-968 병합 셀 전체 선택, 부분 해제 거부와 완전 해제",async()=>{
  assert.equal(state(single,"H6").merged,"G5:H6");
  assert.equal(state(single,"H6").exact,false);
  assert.equal(state(copied,"G5:L6").multiple,true);
  await assert.rejects(merge(single,"H6","unmerge"),/전체/);
  const result=await merge(single,"G5:H6","unmerge");
  assert.doesNotMatch(xml(result,data),/<mergeCells/);
  assert.equal(info(result,"G5").font,"Arial");
});
test("XLSX-969 빈 영역에만 원래 크기로 복사, 충돌과 수식 거부",async()=>{
  assert.equal(state(copied,"K5").merged,"K5:L6");
  assert.equal(info(copied,"K5").font,"Arial");
  await assert.rejects(merge(single,"G5:H6","copy","A2"),/빈 영역/);
  await assert.rejects(merge(single,"G5:H6","copy","H6"),/겹칩니다/);
  await assert.rejects(merge(single,"G5:H6","copy","XFD5"),/범위/);
  const styled=editStyle(single,"Data","A7",{vertical:"top"});
  await assert.rejects(merge(styled,"G5:H6","copy","A7"),/빈 영역/);
  const f=await merge(source,"C3:D3");
  await assert.rejects(merge(f,"C3:D3","copy","A6"),/수식/);
});
test("XLSX-970 행열 삽입 시 병합 내부 확장, 뒤쪽 이동, 수식 참조 추적",async()=>{
  for (const bytes of [first,second]) {
    assert.equal(state(bytes,"G5").merged,"G5:I7");
    assert.equal(state(bytes,"L5").merged,"L5:M7");
    assert.match(xml(bytes,data),/SUM\(I8:I9\)/);
    assert.match(xml(bytes,data),/r="I9"/);
  }
  assert.match(xml(second,data),/<v>35<\/v>/);
  await assert.rejects(merge(single,"G5:H6","row","0"),/삽입/);
  await assert.rejects(merge(single,"A1","column","H2"),/삽입/);
  const edge=await merge(source,"XFC1:XFD1");
  await assert.rejects(merge(edge,"A1","column","A"),/끝/);
});
