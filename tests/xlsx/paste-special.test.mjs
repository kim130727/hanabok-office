import test from "node:test";
import assert from "node:assert/strict";
import {unzipSync,strToU8,zipSync} from "fflate";
import {exercise} from "../../verification/office-oracle/write-xlsx-paste-special.mjs";
import {xml} from "../../verification/office-oracle/xlsx-paste-special-cases.mjs";
import {pastePlan,pasteSpecial} from "../../src/adapters/office/xlsxPasteSpecial.js";
import {inspectStyle} from "../../src/adapters/office/xlsxCellStyle.js";
import {checkOfficeSave} from "../../src/adapters/office/officeSaveGuard.js";

const {source,first,second}=await exercise();
const path="xl/worksheets/sheet1.xml",sheet=b=>xml(b,path);
const paste=(mode,range,destination,bytes=source)=>pasteSpecial(bytes,"Data",{mode,source:range,destination});
function cell(bytes,ref) {
  return sheet(bytes).match(new RegExp('<c r="'+ref+'"[^>]*>.*?</c>'))?.[0]??"";
}
function patch(fn) {
  const parts=unzipSync(source),before=sheet(source),after=fn(before);
  assert.notEqual(before,after);
  parts[path]=strToU8(after);
  return zipSync(parts);
}

test("XLSX-991 더하기, 영역 반복과 겹치는 원본 보호",async()=>{
  assert.match(cell(first,"D1"),/<v>24<\/v>/);
  assert.match(cell(first,"D2"),/<v>9<\/v>/);
  assert.match(cell(second,"I1"),/<v>125<\/v>/);
  assert.equal(inspectStyle(first,"Data","D1").numFmtId,2);
  const tiled=await paste("add","A1","E1:F1");
  for (const key of ["E1","F1"]) assert.match(cell(tiled,key),/<v>24<\/v>/);
  const overlap=await paste("add","A1:A2","A2");
  assert.match(cell(overlap,"A3"),/<v>8<\/v>/);
  assert.equal(checkOfficeSave(source,second,"xlsx"),null);
});
test("XLSX-992 대상에서 원본 빼기 및 범위 검증",async()=>{
  assert.match(cell(second,"E1"),/<v>16<\/v>/);
  assert.equal(pastePlan({mode:"subtract",source:"B2:A1",destination:"D4"}).target.a1,"D4:E5");
  await assert.rejects(paste("subtract","A1:A2","A3:A5"),/배수/);
  await assert.rejects(paste("subtract","A1:A4097","B1"),/4,096/);
  await assert.rejects(paste("subtract","A1:B1","XFD1"),/범위/);
});
test("XLSX-993 곱하기와 잘못된 숫자·보호·병합 거부",async()=>{
  assert.match(cell(second,"F1"),/<v>80<\/v>/);
  await assert.rejects(paste("multiply","B5","A1"),/숫자/);
  for(const block of ['<sheetProtection sheet="1"/>','<mergeCells count="1"><mergeCell ref="D1:E1"/></mergeCells>']) {
    const locked=patch(s=>s.replace("</sheetData>","</sheetData>"+block));
    await assert.rejects(paste("multiply","A1","D1",locked),/보호|병합/);
  }
});
test("XLSX-994 나누기 순서와 0 나누기 오류 셀",async()=>{
  assert.match(cell(second,"G1"),/<v>5<\/v>/);
  const zero=patch(s=>s.replace("<v>4</v>","<v>0</v>"));
  assert.match(cell(await paste("divide","A1","G1",zero),"G1"),/#DIV\/0!/);
});
test("XLSX-995 수식 결과만 복사하고 기존 대상 글꼴과 원본 표시 형식 유지",async()=>{
  for (const bytes of [first,second]) {
    assert.match(cell(bytes,"D3"),/><v>16<\/v>/);
    assert.doesNotMatch(cell(bytes,"D3"),/<f>/);
    assert.equal(inspectStyle(bytes,"Data","D3").formatCode,'0.00" kg"');
    assert.equal(inspectStyle(bytes,"Data","D3").font,"Arial");
  }
  const stale=patch(s=>s.replace("<v>16</v>","<v>19</v>"));
  assert.match(cell(await paste("values","B3","D3",stale),"D3"),/<v>16<\/v>/);
});
test("XLSX-996 수식과 숫자 형식, 상대·절대·혼합 참조 이동",()=>{
  assert.match(cell(first,"D4"),/<f>C4\+\$A4\+D\$1\+\$A\$1<\/f><v>45<\/v>/);
  assert.match(cell(second,"D4"),/<v>50<\/v>/);
  assert.equal(inspectStyle(second,"Data","D4").formatCode,'0.00" kg"');
  assert.equal(xml(first,"xl/worksheets/sheet2.xml"),xml(source,"xl/worksheets/sheet2.xml"));
});
test("XLSX-997 열 너비만 붙여넣고 대상 값 유지",async()=>{
  assert.match(sheet(second),/<col min="8" max="8" width="23"/);
  const widths=await paste("widths","B1","H1");
  assert.equal(cell(widths,"H1"),cell(source,"H1"));
  assert.equal(xml(widths),xml(source));
});
test("XLSX-998 대상 테두리 유지, 원본 글꼴과 값 붙여넣기",async()=>{
  const info=inspectStyle(second,"Data","D5");
  assert.equal(info.edges.bottom.style,"double");
  assert.equal(info.edges.left,undefined);
  assert.equal(info.font,"Arial");
  assert.match(cell(second,"D5"),/<v>1<\/v>/);
  const withNote=await paste("noBorders","B6","D6");
  assert.match(xml(withNote,"xl/comments1.xml"),/ref="D6"/);
});
test("XLSX-999 메모와 VML 도형의 대상 주소 일치 및 중복 방지",async()=>{
  const again=await paste("notes","B6","D6",second);
  assert.equal((xml(again,"xl/comments1.xml").match(/ref="D6"/g)??[]).length,1);
  assert.match(xml(again,"xl/drawings/vmlDrawing1.vml"),/<x:Row>5<\/x:Row><x:Column>3<\/x:Column>/);
  assert.equal(cell(again,"D6"),cell(second,"D6"));
  await assert.rejects(paste("notes","A1","D2"),/메모/);
});
test("XLSX-1000 유효성 검사 참조 이동과 기존 규칙의 나머지 영역 보존",async()=>{
  assert.match(sheet(second),/sqref="D7"><formula1>C7<\/formula1><formula2>\$A\$1\+10<\/formula2>/);
  assert.match(cell(second,"D7"),/<v>8<\/v>/);
  const original=patch(s=>s.replace('sqref="F7"','sqref="C7:F7"'));
  const changed=await paste("validation","B7","D7",original);
  assert.match(sheet(changed),/sqref="C7 E7:F7"/);
  await assert.rejects(paste("validation","A1","D1"),/유효성/);
});
