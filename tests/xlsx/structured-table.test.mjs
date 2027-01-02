import test from "node:test";
import assert from "node:assert/strict";
import {strToU8,unzipSync,zipSync} from "fflate";
import {openWorkbook} from "@betteroffice/xlsx";
import {exercise} from "../../verification/office-oracle/write-xlsx-structured-table.mjs";
import {xml,base,cases} from "../../verification/office-oracle/xlsx-structured-table-cases.mjs";
import {editTable,tableHeaderError,tableIndex,expandTableInputs} from "../../src/adapters/office/xlsxStructuredTable.js";
import {reviseFormula} from "../../src/adapters/office/xlsxTableReferences.js";
import {checkOfficeSave} from "../../src/adapters/office/officeSaveGuard.js";

const {source,first,second}=await exercise();
const sheetPath=i=>"xl/worksheets/sheet"+(i+1)+".xml";
const tablePath=i=>"xl/tables/table"+(i+1)+".xml";
const sheet=(bytes,i)=>xml(bytes,sheetPath(i));
const table=(bytes,i)=>xml(bytes,tablePath(i));
const change=(i,options={},bytes=source)=>editTable(bytes,cases[i][0],{...base(i),...cases[i][1],...options});
function patch(bytes,path,fn) {
  const parts=unzipSync(bytes),before=xml(bytes,path),after=fn(before);
  assert.notEqual(before,after);
  parts[path]=strToU8(after);
  return zipSync(parts);
}
function verify(i) {
  for(const bytes of [first,second]) {
    const info=tableIndex(bytes)[i];
    assert.equal(info.area.a1,cases[i][2]);
    assert.equal(info.columns.length,cases[i][3]);
    assert.equal(info.filtered,i!==9);
    assert.equal(info.sheetId,"sheet:"+i);
    assert.ok(table(bytes,i).includes("TableStyleMedium4"));
    if (i!==9) assert.ok(table(bytes,i).includes('<autoFilter ref="'+(i>=5?"B2:D5":cases[i][2])+'"'));
  }
}
test("XLSX-1041 바로 아래 새 행만 자동 확장하고 구조화 합계를 갱신",async()=>{
  verify(0);
  assert.match(sheet(second,0),/SUM\(Order1\[Score\]\)<\/f><v>70<\/v>/);
  assert.equal(await expandTableInputs(source,source,tableIndex(source)),source);
  assert.equal(checkOfficeSave(source,second,"xlsx"),null);
  await assert.rejects(change(0,{count:2000}),/4,096/);
  await assert.rejects(change(0,{range:"B2:D3"}),/범위/);
  const protectedSheet=patch(source,sheetPath(0),s=>s.replace("</sheetData>","</sheetData><sheetProtection sheet=\"1\"/>"));
  await assert.rejects(change(0,{},protectedSheet),/보호/);
});
test("XLSX-1042 오른쪽 새 데이터는 자동 머리글을 얻고 기존 머리글은 보존",async()=>{
  verify(1);
  assert.equal(tableIndex(second)[1].columns[3],"Extra");
  const book=openWorkbook(source);
  let out;
  try {
    book.editCell(0,2,4,"55");
    out=await expandTableInputs(source,book.save(),tableIndex(source));
  } finally {book.dispose();}
  assert.deepEqual(tableIndex(out)[0].columns,["Item","Score","Qty","Column4"]);
  assert.match(sheet(out,0),/<t>Column4<\/t>/);
  assert.equal(tableIndex(out)[1].area.a1,"B2:D5");
  await assert.rejects(change(1,{header:"Overwrite"}),/기존 머리글/);
});
test("XLSX-1043 머리글의 대소문자·공백·유니코드 중복 차단",async()=>{
  verify(2);
  assert.match(table(second,2),/name="Bonus"/);
  await assert.rejects(change(2,{header:" score "}),/이미 사용/);
  await assert.rejects(change(3,{header:"ITEM"}),/이미 사용/);
  assert.ok(tableHeaderError(["금액"],-1,"금액".normalize("NFD")));
  assert.ok(tableHeaderError([],0,"a".repeat(256)));
});
test("XLSX-1044 열 이름과 다른 시트의 구조화 참조를 갱신하고 인용문 보존",async()=>{
  verify(3);
  assert.match(sheet(second,3),/SUM\(Order4\[Points\]\)/);
  assert.match(sheet(second,10),/SUM\(Order4\[Points\]\)/);
  assert.match(sheet(second,10),/Order4\[Score\]/);
  const text='SUM(Order4[[#Data],[Score]],[@Score],Other[Score],"Order4[Score]")';
  assert.equal(reviseFormula(text,true,"Order4","Score","Amount"),
    'SUM(Order4[[#Data],[Amount]],[@Amount],Other[Score],"Order4[Score]")');
  const linked="SUM('[Book.xlsx]Sales'!Order4[Score],[1]Order4[Score])";
  assert.equal(reviseFormula(linked,false,"Order4","Score","Amount"),linked);
  const escaped=await change(3,{header:'A & B'});
  assert.match(table(escaped,3),/name="A &amp; B"/);
});
test("XLSX-1045 표 안의 열만 삭제하고 삭제된 참조를 #REF!로 변경",async()=>{
  verify(4);
  assert.deepEqual(tableIndex(second)[4].columns,["Item","Qty"]);
  assert.match(sheet(second,4),/SUM\(#REF!\)/);
  assert.match(sheet(second,10),/SUM\(#REF!\)/);
  assert.match(sheet(second,4),/<c r="C3"[^>]*><v>3<\/v>/);
  assert.doesNotMatch(sheet(second,4),/<c r="D3"/);
  const one=await change(4,{range:"B2:C5"},second);
  await assert.rejects(change(4,{range:"B2:B5",index:0},one),/하나 이상/);
});
test("XLSX-1046 COUNT는 숫자만 집계하며 기존 총계 행을 재사용",async()=>{
  verify(5);
  assert.match(table(second,5),/totalsRowFunction="countNums"/);
  assert.match(sheet(second,5),/SUBTOTAL\(102,Order6\[Score\]\)<\/f><v>2<\/v>/);
  const out=await change(5,{mode:"max",range:"B2:D6"},second);
  assert.equal(tableIndex(out)[5].area.a1,"B2:D6");
  assert.match(sheet(out,5),/SUBTOTAL\(104,Order6\[Score\]\)<\/f><v>20<\/v>/);
});
test("XLSX-1047 AVERAGE 집계 시 표 아래 기존 데이터 보호",async()=>{
  verify(6);
  assert.match(sheet(second,6),/SUBTOTAL\(101,Order7\[Score\]\)<\/f><v>15<\/v>/);
  const out=patch(source,sheetPath(6),s=>s.replace("</sheetData>",'<row r="6"><c r="B6"><v>0</v></c></row></sheetData>'));
  await assert.rejects(change(6,{},out),/비워/);
});
test("XLSX-1048 MIN과 MAX를 같은 총계 행에 보존",()=>{
  verify(7);
  assert.match(sheet(second,7),/SUBTOTAL\(105,Order8\[Score\]\)<\/f><v>10<\/v>/);
  assert.match(sheet(second,7),/SUBTOTAL\(104,Order8\[Qty\]\)<\/f><v>8<\/v>/);
});
test("XLSX-1049 사용자 총계 수식과 캐시를 동기화하고 잘못된 입력 차단",async()=>{
  verify(8);
  assert.match(table(second,8),/<totalsRowFormula>SUM\(Order9\[Score\]\)\*2<\/totalsRowFormula>/);
  assert.match(sheet(second,8),/SUM\(Order9\[Score\]\)\*2<\/f><v>60<\/v>/);
  for (const formula of ["","=Other!C3","=WEBSERVICE(A1)","=1/0"]) await assert.rejects(change(8,{formula}));
  const out=await change(8,{mode:"min",range:"B2:D6"},second);
  assert.doesNotMatch(table(out,8),/totalsRowFormula/);
});
test("XLSX-1050 표 필터를 제거하고 다른 표와 수동 숨김을 유지",async()=>{
  verify(9);
  assert.doesNotMatch(table(second,9),/<autoFilter/);
  assert.match(table(second,8),/<autoFilter/);
  const rows=patch(source,sheetPath(9),s=>s.replace(/<row r="([34])"/g,'<row r="$1" hidden="1"'));
  const filtered=patch(rows,tablePath(9),s=>s.replace(/<filterColumn colId="0"[^>]*\/>/,
    '<filterColumn colId="0"><filters><filter val="Apple"/></filters></filterColumn>'));
  const out=await change(9,{},filtered);
  assert.match(sheet(out,9),/<row r="3" hidden="1"/);
  assert.doesNotMatch(sheet(out,9),/<row r="4"[^>]*hidden/);
  await assert.rejects(change(9,{},out),/제거할/);
});
