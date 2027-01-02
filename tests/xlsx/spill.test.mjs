import test from "node:test";
import assert from "node:assert/strict";
import {strToU8,zipSync,unzipSync} from "fflate";
import {change,exercise} from "../../verification/office-oracle/write-xlsx-spill.mjs";
import {sheet,xml} from "../../verification/office-oracle/xlsx-spill-cases.mjs";
import {containsArray,guardSpill,spillDecision,spillIndex,preserveSpills} from "../../src/adapters/office/xlsxSpill.js";
import {prepareXlsxForEditing,normalizeXlsxFormulaCaches} from "../../src/adapters/office/xlsxFormulaCaches.js";
import {checkOfficeSave} from "../../src/adapters/office/officeSaveGuard.js";

const {source,small,large,deleted,created}=await exercise();
const list=spillIndex(source)[0].arrays;
const decide=(row,col,input)=>guardSpill(list,{row,col},input);
const grow="=SEQUENCE(4,1,10,2)";
test("XLSX-921 앵커 변경과 재생성, 메타데이터 유지",async()=>{
  for (const bytes of [small,large,created]) {
    assert.equal(checkOfficeSave(source,bytes,"xlsx"),null);
    assert.equal(spillIndex(bytes)[0].arrays[0].dynamic,true);
    assert.match(xml(bytes),/<c r="B1" cm="1"><f t="array"/);
    assert.doesNotMatch(xml(bytes),/hanabok\.xlsx\.spill/);
  }
  assert.match(xml(created),/ref="B1:B3"/);
  assert.equal(spillDecision(list,{row:0,col:1},grow).action,"spill");
  assert.equal(decide(0,1,grow).action,"refuse");
  const parts=unzipSync(large);
  parts[sheet]=strToU8(xml(large).replace(' cm="1"',""));
  assert.equal(xml(preserveSpills(zipSync(parts),spillIndex(large))),xml(large));
});
test("XLSX-922 스필 자식 입력, 붙여넣기와 삭제 거부",async()=>{
  assert.ok(containsArray(list,{anchor:{row:2,col:2},focus:{row:1,col:0}}));
  assert.ok(!containsArray(list,{anchor:{row:3,col:0},focus:{row:4,col:3}}));
  for (const value of ["12","=1+2","",grow]) {
    assert.match(decide(1,1,value).message,/B1/);
    await assert.rejects(change(source,value,1,1),/스필 결과/);
  }
});
test("XLSX-923 병합 범위 충돌과 주변 값 보호",async()=>{
  await assert.rejects(change(source,grow,0,9),/병합/);
  await assert.rejects(change(source,"=SEQUENCE(6,1)"),/B6/);
  assert.ok(xml(source).includes('<c r="B6"><v>700</v>'));
});
test("XLSX-924 마지막 행과 열 경계, 과대 배열 거부",async()=>{
  assert.match(decide(1048575,0,grow).message,/경계/);
  assert.match(decide(0,16383,"=SEQUENCE(1,2)").message,/경계/);
  assert.match(decide(0,0,"=SEQUENCE(4097)").message,/4,096/);
  assert.equal(spillDecision(list,{row:1048574,col:16382},"=SEQUENCE(2,2)").action,"spill");
});
test("XLSX-925 표 내부 및 표와 겹치는 배열 제한",async()=>{
  await assert.rejects(change(source,grow,1,12),/표 내부/);
  await assert.rejects(change(source,grow,0,12),/표 내부/);
});
test("XLSX-926 축소한 뒤 이전 자식 정리와 서식 보존",()=>{
  assert.match(xml(small),/ref="B1:B2"/);
  assert.match(xml(small),/<c r="B2" s="1"><v>12<\/v>/);
  assert.doesNotMatch(xml(small),/<c r="B3"/);
  assert.ok(xml(small).includes("ANCHORARRAY(B1))</f><v>22</v>"));
});
test("XLSX-927 확대 시 자식 생성, 참조 갱신 및 2차원 배열",async()=>{
  assert.match(xml(large),/ref="B1:B4"/);
  assert.ok(xml(large).includes('<c r="B4"><v>16</v>'));
  assert.ok(xml(large).includes("ANCHORARRAY(B1))</f><v>52</v>"));
  const wide=await change(source,"=SEQUENCE(2,2,10,3)",6,1);
  assert.match(xml(wide),/ref="B7:C8"/);
  assert.ok(xml(wide).includes('<c r="C8"><v>19</v>'));
});
test("XLSX-928 앵커 삭제 후 #REF! 전달과 재생성 후 복구",()=>{
  assert.doesNotMatch(xml(deleted),/<c r="B[134]"/);
  assert.ok(xml(deleted).includes("ANCHORARRAY(B1))</f><v>#REF!</v>"));
  assert.ok(xml(created).includes("ANCHORARRAY(B1))</f><v>18</v>"));
  assert.match(decide(0,3,"=SUM(B1#)").input,/SUM\(B1:B3\)/);
});
test("XLSX-929 암시적 교차 행·열, 교차하지 않는 경우와 저장 수식 복원",()=>{
  assert.match(decide(1,4,"=@A1:A3").input,/,A2\)$/);
  assert.match(decide(5,2,"=@A1:D1").input,/,C1\)$/);
  assert.match(decide(4,4,"=@A1:A3").input,/#VALUE!/);
  assert.equal(decide(4,4,'="@A1:A3"'),undefined);
  const original=xml(large);
  assert.ok(original.includes("<f>_xlfn.SINGLE(A1:A3)</f><v>8</v>"));
  assert.equal(xml(normalizeXlsxFormulaCaches(prepareXlsxForEditing(large))),original);
});
test("XLSX-930 레거시 배열은 메타데이터와 별개로 고정",async()=>{
  for (const row of [0,1]) {
    assert.match(decide(row,7,"").message,/레거시/);
    await assert.rejects(change(source,grow,row,7),/레거시/);
  }
  assert.equal(spillIndex(large)[0].arrays[1].dynamic,false);
  assert.ok(xml(large).includes('<c r="H1"><f t="array" ref="H1:H2">A1:A2*2</f>'));
});
