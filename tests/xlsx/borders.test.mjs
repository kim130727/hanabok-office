import test from "node:test";
import assert from "node:assert/strict";
import {unzipSync,strToU8,zipSync} from "fflate";
import {exercise} from "../../verification/office-oracle/write-xlsx-borders.mjs";
import {styles,xml,main,alternate} from "../../verification/office-oracle/xlsx-borders-cases.mjs";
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
test("XLSX-951 이중선은 공유 셀과 다른 시트에서 분리",()=>{
  for (const bytes of [first,second]) {
    assert.deepEqual(info(bytes).edges.left,main.edges.left);
    assert.deepEqual(info(bytes,"B1").edges,{});
    assert.deepEqual(inspectStyle(bytes,"Archive","A1").edges,{});
    assert.equal(checkOfficeSave(source,bytes,"xlsx"),null);
  }
  assert.equal(xml(first,archive),xml(source,archive));
  assert.equal(editStyle(first,"Data","A1",main),first);
});
test("XLSX-952 굵은 위쪽 선 교체 시 나머지 선과 글꼴 유지",()=>{
  const next=editStyle(second,"Data","A1",{edges:{top:null}});
  const {top,...others}=main.edges;
  assert.deepEqual(info(second).edges.top,top);
  assert.deepEqual(info(next).edges,others);
  assert.equal(info(next).font,"Arial");
});
test("XLSX-953 가는 선은 빈 영역에도 같은 스타일 레코드 재사용",()=>{
  const next=editStyle(first,"Data","D3:E4",{edges:{right:{style:"thin"}}});
  assert.equal(info(next,"E4").edges.right.style,"thin");
  assert.match(xml(next,data),/<c r="D3" s="(\d+)"\/><c r="E3" s="\1"\/>/);
  assert.match(xml(next,data),/dimension ref="A1:E4"/);
});
test("XLSX-954 점선과 기본 자동 색, 부분 테두리의 삽입 순서",()=>{
  const sparse=patch(source,styles,s=>s.replace(/<border>.*?<\/border>/,'<border><bottom style="hair"/></border>'));
  const next=editStyle(sparse,"Data","A1",{edges:{left:main.edges.left}});
  assert.match(xml(next),/<left style="double">.*?<\/left><bottom style="hair"\/>/);
  assert.match(xml(second),/<bottom style="dotted"><color auto="1"\/>/);
  assert.throws(()=>editStyle(source,"Data","A1",{edges:{top:{style:"bad"}}}),/선 종류/);
});
test("XLSX-955 하향 대각선 해제와 공유 선 보존",()=>{
  const both=editStyle(second,"Data","A1",{edges:{diagonalUp:main.edges.diagonalDown}});
  const one=editStyle(both,"Data","A1",{edges:{diagonalDown:null}});
  assert.equal(info(one).edges.diagonalDown,undefined);
  assert.deepEqual(info(one).edges.diagonalUp,main.edges.diagonalDown);
  const none=editStyle(one,"Data","A1",{edges:{diagonalUp:null}});
  assert.equal(info(none).edges.diagonalUp,undefined);
  assert.deepEqual(info(none).edges.left,main.edges.left);
});
test("XLSX-956 상향 대각선과 충돌하는 선 지정 차단",()=>{
  assert.deepEqual(info(second,"C1").edges,alternate.edges);
  const mixed=editStyle(first,"Data","A1:B1",alternate);
  assert.deepEqual(info(mixed).edges.diagonalDown,alternate.edges.diagonalUp);
  assert.deepEqual(info(mixed,"B1").edges,alternate.edges);
  assert.throws(()=>editStyle(first,"Data","C1",{edges:{...main.edges,...alternate.edges}}),/공유/);
});
test("XLSX-957 RGB ARGB 저장과 잘못된 색 거부",()=>{
  assert.match(xml(first),/<left style="double"><color rgb="FF125640"\/>/);
  for (const rgb of ["#FFF","red",42,'#"']) assert.throws(()=>editStyle(source,"Data","A1",{edges:{left:{style:"thin",rgb}}}),/RGB/);
});
test("XLSX-958 테마 색 인덱스 보존 및 중복 색 입력 거부",()=>{
  assert.equal(xml(source,"xl/theme/theme1.xml"),xml(second,"xl/theme/theme1.xml"));
  assert.match(xml(second),/<diagonal style="thick"><color theme="5"\/>/);
  for (const theme of [10,-1,0.5]) assert.throws(()=>editStyle(first,"Data","A1",{edges:{top:{style:"thin",theme}}}),/테마/);
  assert.throws(()=>editStyle(first,"Data","A1",{edges:{left:{...main.edges.left,theme:1}}}),/테마/);
});
test("XLSX-959 음수 각도와 양수 경계, 정렬 이외 요소 보존",()=>{
  assert.equal(info(second).rotation,-45);
  assert.match(xml(second),/horizontal="center" wrapText="1" textRotation="135"/);
  for (const rotation of [-90,0,45,90]) {
    const next=editStyle(first,"Data","C2",{rotation});
    assert.equal(info(next,"C2").rotation,rotation);
    assert.match(xml(next,data),/<f>SUM\(A2:B2\)<\/f><v>30<\/v>/);
  }
  for (const rotation of [-91,91,1.2,180]) assert.throws(()=>editStyle(source,"Data","A1",{rotation}),/각도/);
});
test("XLSX-960 세로 쓰기와 세로 위치 독립 변경, 수식 재계산",()=>{
  assert.equal(info(second,"C1").rotation,255);
  assert.equal(info(second,"C1").vertical,"top");
  const next=editStyle(second,"Data","C1",{vertical:"bottom"});
  assert.equal(info(next,"C1").rotation,255);
  assert.equal(info(next,"C1").vertical,"bottom");
  assert.match(xml(second,data),/<v>35<\/v>/);
  assert.throws(()=>editStyle(second,"Data","A1",{vertical:"bad"}),/위치/);
  assert.throws(()=>editStyle(second,"Data","A1:A4097",main),/4,096/);
});
