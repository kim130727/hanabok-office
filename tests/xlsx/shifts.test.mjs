import test from "node:test";
import assert from "node:assert/strict";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {openWorkbook} from "@betteroffice/xlsx";
import {shiftBook} from "../../verification/office-oracle/write-xlsx-shifts.mjs";
import {editStructure,shiftCells} from "../../src/adapters/office/xlsxShiftCells.js";
import {shiftPlan,rewriteRefs} from "../../src/adapters/office/xlsxShiftPlan.js";
import {checkOfficeSave} from "../../src/adapters/office/officeSaveGuard.js";

const {source,first,second,stages}=await shiftBook();
const sheet="xl/worksheets/sheet1.xml";
const xml=(bytes,path=sheet)=>strFromU8(unzipSync(bytes)[path]);
const request=(id,range,destination)=>({command:"xlsx."+id,range,destination});
const plan=(...args)=>shiftPlan(request(...args));
const change=(...args)=>editStructure(source,"Data",request(...args));
function modified(transform) {
  const zip=unzipSync(source);
  zip[sheet]=strToU8(transform(xml(source)));
  return zipSync(zip);
}

test("XLSX-841~844 삽입 후 삭제, 다른 시트와 절대 참조 일치",()=>{
  for (const [i,ref] of ["D2","C2","C3","C2"].entries()) {
    const data=stages[i];
    assert.ok(xml(data).includes("<f>"+ref+"+$A$1</f><v>34</v>"));
    assert.ok(xml(data,"xl/worksheets/sheet2.xml").includes("<f>Data!"+ref+"</f><v>23</v>"));
  }
  assert.doesNotMatch(xml(stages[0]),/<c r="B2"/);
  assert.match(xml(stages[0]),/<c r="C2" s="1"><v>22<\/v>/);
  assert.doesNotMatch(xml(stages[2]),/<c r="C2"/);
  assert.match(xml(stages[2]),/<c r="C6"><v>53<\/v>/);
});

test("XLSX-843~844 삭제 참조는 #REF!, 범위 합계는 축소 후 재계산",async()=>{
  const data=await change(844,"A2:A3");
  assert.match(xml(data),/<f>SUM\(A1:A3\)<\/f><v>103<\/v>/);
  const removed=await change(843,"C2");
  assert.match(xml(removed),/<f>#REF!\+\$A\$1<\/f>/);
  assert.match(xml(removed,"xl/worksheets/sheet2.xml"),/<f>#REF!<\/f>/);
});

test("XLSX-845~846 복제 후 상대·절대 참조, 텍스트와 시트 이름 보존",()=>{
  const row=plan(845,"2:3");
  assert.equal(rewriteRefs('IF(B2>0,"B2",B$2+$A3+A4)',row,"Data",true,2),'IF(B4>0,"B2",B$2+$A5+A8)');
  assert.equal(rewriteRefs("'Other tab'!A4+Data!B4",row,"Data",false),"'Other tab'!A4+Data!B6");
  const col=plan(846,"B");
  assert.equal(rewriteRefs("SUM(A1:C1)+$B$3",col,"Data",true,1),"SUM(B1:E1)+$B$3");
  assert.match(xml(stages[4]),/<f>SUM\(A1:A6\)<\/f><v>176<\/v>/);
  assert.match(xml(stages[5]),/<c r="C2" s="1"><v>22<\/v>/);
});

test("XLSX-847~848 양방향 이동의 순열, 이동 중 수식이 분리되면 거부",()=>{
  for (const args of [[847,"2:3","4"],[848,"D:E","B"]]) {
    const p=plan(...args);
    const out=[1,2,3,4,5,6].map(n=>p.map(n,1));
    assert.deepEqual(out,[1,4,5,2,3,6]);
    assert.deepEqual(p.interval(2,5,1,1),[2,5]);
    assert.throws(()=>p.interval(1,3,1,1),/분리/);
  }
  assert.match(xml(stages[6]),/<c r="A3"><v>31<\/v>/);
  assert.match(xml(stages[7]),/<c r="D2" s="1"><v>22<\/v>/);
});

test("XLSX-849~850 기본 복제는 숨김을 포함하고 보이는 항목 복사에서만 제외",async()=>{
  assert.match(xml(await change(845,"4")),/<row\b(?=[^>]* r="5")(?=[^>]* hidden="1")/);
  assert.match(xml(await change(846,"D")),/<col\b(?=[^>]* max="5")(?=[^>]* hidden="1")/);
  await assert.rejects(change(849,"4"),/보이는/);
  await assert.rejects(change(850,"D"),/보이는/);
  assert.match(xml(first),/<c r="A6"><v>21<\/v>/);
  assert.match(xml(first),/<c r="F2" s="1"><v>22<\/v>/);
});

test("XLSX-841~850 WASM 저장과 재저장, 연결 수식과 합계 갱신",()=>{
  for (const [data,sum] of [[first,197],[second,297]]) {
    assert.equal(checkOfficeSave(source,data,"xlsx"),null);
    const book=openWorkbook(data);
    try {
      const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
      const cells=book.readCells({ranges:[{sheetId,range:{kind:"a1",a1:"H1:I1"}}]}).ranges[0].cells[0];
      assert.deepEqual(cells.map(c=>c.formula),["C2+$A$1","SUM(A1:A7)"]);
      assert.deepEqual(cells.map(c=>c.value.value),[sum-163,sum]);
    } finally {book.dispose();}
  }
});

test("XLSX-841~850 범위 오류, 시트 경계, 보호와 병합, 수식 일부만 이동하는 변경 거부",()=>{
  assert.throws(()=>plan(841,"A1,C1"),/불연속/);
  assert.throws(()=>plan(847,"2:3","1048576"),/끝/);
  assert.throws(()=>plan(846,"XFD"),/공간/);
  assert.throws(()=>shiftCells(source,"Data",request(841,"A2")),/일부/);
  for (const tag of ['<sheetProtection sheet="1"/>','<mergeCells><mergeCell ref="A1:B1"/></mergeCells>']) {
    const bytes=modified(s=>s.replace("</worksheet>",tag+"</worksheet>"));
    assert.throws(()=>shiftCells(bytes,"Data",request(842,"C2")),/보호|병합/);
  }
  const edge=modified(s=>s.replace("</sheetData>",'<row r="1048576"><c r="C1048576"><v>2</v></c></row></sheetData>'));
  assert.throws(()=>shiftCells(edge,"Data",request(842,"C2")),/마지막/);
});

test("XLSX-845 복제된 수식의 상대 행만 조정하고 상수와 서식을 유지",async()=>{
  const sample=modified(s=>s.replace('<c r="C2"><v>23</v></c>','<c r="C2"><f>A2+$A$1</f><v>32</v></c>'));
  assert.match(xml(sample),/<f>A2\+\$A\$1<\/f>/);
  const changed=await editStructure(sample,"Data",request(845,"2"));
  assert.match(xml(changed),/<c r="C3"><f>A3\+\$A\$1<\/f><v>32<\/v>/);
  assert.match(xml(changed),/<c r="B3" s="1"><v>22<\/v>/);
});
