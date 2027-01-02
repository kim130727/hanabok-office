import test from "node:test";
import assert from "node:assert/strict";
import {unzipSync,strToU8,zipSync} from "fflate";
import {exercise} from "../../verification/office-oracle/write-xlsx-cell-style.mjs";
import {styles,xml,main,alternate} from "../../verification/office-oracle/xlsx-cell-style-cases.mjs";
import {editStyle,inspectStyle,shade} from "../../src/adapters/office/xlsxCellStyle.js";
import {checkOfficeSave} from "../../src/adapters/office/officeSaveGuard.js";

const {source,merged,first,second}=await exercise();
const info=(bytes,address="A1")=>inspectStyle(bytes,"Data",address);
const data="xl/worksheets/sheet1.xml",archive="xl/worksheets/sheet2.xml";
function patch(bytes,path,fn) {
  const parts=unzipSync(bytes),before=xml(bytes,path),next=fn(before);
  assert.notEqual(next,before);
  parts[path]=strToU8(next);
  return zipSync(parts);
}
test("XLSX-941 테마 글꼴 상속, 테마 원본과 주변 서식 유지",()=>{
  assert.equal(info(first).scheme,"major");
  assert.equal(info(second).font,"Cambria");
  assert.equal(info(second,"B1").scheme,"minor");
  assert.equal(info(second,"B1").font,"Calibri");
  assert.equal(xml(source,"xl/theme/theme1.xml"),xml(second,"xl/theme/theme1.xml"));
  assert.equal(info(second,"C1").font,"Arial");
  assert.equal(checkOfficeSave(source,second,"xlsx"),null);
});
test("XLSX-942 자동 글꼴 색은 기존 공유 글꼴의 고정색과 별개",()=>{
  assert.ok(info(second).auto);
  assert.ok(!info(second,"C1").auto);
  assert.match(xml(second),/<color auto="1"\/>/);
  assert.match(xml(second),/<color rgb="FF125640"\/>/);
});
test("XLSX-943 위첨자는 대상 범위의 수식·숫자 형식을 보존",()=>{
  const changed=editStyle(first,"Data","A2:C2",{script:"superscript"});
  assert.equal(info(changed,"C2").script,"superscript");
  assert.match(xml(changed,data),/<f>SUM\(A2:B2\)<\/f><v>30<\/v>/);
  assert.match(xml(changed),/<xf numFmtId="2" fontId="\d+"[^>]*applyFont="1"/);
  assert.match(xml(second,data),/<v>35<\/v>/);
});
test("XLSX-944 아래첨자와 보통 전환, 원래 글꼴 공유 셀 격리",()=>{
  assert.equal(info(second,"B1").script,"subscript");
  const reset=editStyle(second,"Data","B1",{script:"baseline"});
  assert.equal(info(reset,"B1").script,"baseline");
  assert.equal(info(reset).script,"superscript");
});
test("XLSX-945 회계 한 줄·두 줄과 밑줄 해제",()=>{
  assert.equal(info(first).underline,"singleAccounting");
  assert.equal(info(second,"B1").underline,"doubleAccounting");
  const reset=editStyle(second,"Data","A1:B1",{underline:"none"});
  assert.equal(info(reset).underline,"none");
  assert.equal(info(reset,"B1").underline,"none");
});
test("XLSX-946 윤곽과 기존 맞춤 보존",()=>{
  for (const file of [source,first,second]) {
    assert.ok(info(file).outline);
    assert.ok(info(file,"B1").outline);
    assert.match(xml(file),/horizontal="center" wrapText="1"/);
  }
});
test("XLSX-947 그림자 사용과 명시적 해제 모두 유지",()=>{
  assert.ok(info(second).shadow);
  const off=patch(source,styles,s=>s.replace("<shadow/>",'<shadow val="0"/>'));
  const changed=editStyle(off,"Data","A1",main);
  assert.equal(info(changed).shadow,false);
  assert.equal(xml(changed).match(/<shadow val="0"\/>/g).length,2);
});
test("XLSX-948 빈 행과 셀을 포함한 범위의 채우기, 영역 밖은 보존",()=>{
  const filled=editStyle(source,"Data","B1:D4",{fill:4});
  for (const ref of ["B1","C2","D2","C3","D4"]) assert.equal(info(filled,ref).colorIndex,4);
  assert.equal(info(filled,"A1").colorIndex,-1);
  assert.match(xml(filled,data),/<dimension ref="A1:D4"/);
  assert.equal(xml(filled,archive),xml(source,archive));
  const empty=patch(source,data,s=>s.replace(/<sheetData>.*?<\/sheetData>/,"<sheetData/>"));
  const changed=editStyle(empty,"Data","C3:D4",{fill:6});
  assert.equal(info(changed,"D4").colorIndex,6);
  assert.equal(info(changed,"B3").colorIndex,-1);
  assert.throws(()=>editStyle(source,"Data","A1:A5000",main),/4,096/);
  const protectedSheet=patch(source,data,s=>s.replace("</sheetData>",'</sheetData><sheetProtection sheet="1"/>'));
  assert.throws(()=>editStyle(protectedSheet,"Data","A1",main),/보호/);
});
test("XLSX-949 밝게·어둡게 색조 적용과 경계 검사",()=>{
  assert.equal(info(second).tint,0.4);
  assert.equal(info(second,"B1").tint,-0.25);
  assert.equal(shade("#4F81BD",1),"#ffffff");
  assert.equal(shade("#4F81BD",-1),"#000000");
  assert.equal(shade("#4F81BD",0),"#4f81bd");
  for (const tint of [-1.1,NaN,1.2]) assert.throws(()=>editStyle(source,"Data","A1",{fill:4,tint}),/색조/);
  assert.throws(()=>editStyle(source,"Data","A1",{fill:99}),/테마/);
});
test("XLSX-950 중복 병합과 반복 적용 시 ID 재사용, 다른 시트·행·열 참조 추적",()=>{
  assert.equal(info(source).duplicates,1);
  const reused=editStyle(source,"Archive","A1",main);
  assert.equal(inspectStyle(reused,"Archive","A1").script,"superscript");
  assert.equal(info(reused).font,"Arial");
  assert.equal(info(merged).duplicates,0);
  assert.equal(editStyle(merged,"Data","A1",main),merged);
  assert.equal(editStyle(first,"Data","B1",alternate),first);
  assert.equal(editStyle(first,"Data","C1",{merge:true}),first);
  assert.equal(inspectStyle(first,"Archive","A1").font,"Arial");
  assert.match(xml(merged,archive),/r="A1" s="1"/);
  const refs=patch(source,archive,s=>s.replace("<sheetData>",'<cols><col min="2" max="3" style="3"/></cols><sheetData>').replace('<row r="1"', '<row r="1" s="3" customFormat="1"'));
  const compact=editStyle(refs,"Data","A1",{merge:true});
  assert.match(xml(compact,archive),/max="3" style="1"/);
  assert.match(xml(compact,archive),/<row r="1" s="1"/);
  assert.equal(xml(compact,data),xml(source,data));
  assert.throws(()=>editStyle(patch(source,archive,s=>s.replace('s="3"','s="91"')),"Data","B2",main),/스타일 참조/);
});
