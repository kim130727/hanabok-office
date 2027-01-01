import test from "node:test";
import assert from "node:assert/strict";
import {strFromU8,unzipSync} from "fflate";
import {openWorkbook} from "@betteroffice/xlsx";
import {syntaxBook} from "../../verification/office-oracle/write-xlsx-formula-syntax.mjs";
import {cases} from "../../verification/office-oracle/xlsx-formula-syntax-cases.mjs";
import {formulaIssue,prepareIntersection,originalIntersection} from "../../src/adapters/office/xlsxFormulaSyntax.js";
import {formulaCommit,worksheetOptions} from "../../src/adapters/office/xlsxFormulaOptions.js";
import {prepareXlsxForEditing} from "../../src/adapters/office/xlsxFormulaCaches.js";
import {checkOfficeSave} from "../../src/adapters/office/officeSaveGuard.js";

const {source,first,second}=await syntaxBook();
function reopen(bytes) {
  assert.equal(checkOfficeSave(source,bytes,"xlsx"),null);
  const xml=strFromU8(unzipSync(bytes)["xl/worksheets/sheet1.xml"]);
  assert.ok(!xml.includes("hanabok.xlsx.intersect"));
  const book=openWorkbook(prepareXlsxForEditing(bytes));
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    book.recalculate();
    return book.readCells({ranges:[{sheetId,range:{kind:"a1",a1:"D1:D13"}}]}).ranges[0].cells.map(row=>row[0]);
  } finally {book.dispose();}
}
const saved=reopen(first),again=reopen(second);
for (const [i,[formula,v1,v2,bad,at]] of cases.entries()) {
  const id=i<10?871+i:[876,876,873][i-10];
  test("XLSX-"+id+" 수식 조회와 재계산 "+formula,()=>{
    for (const [cells,value] of [[saved,v1],[again,v2]]) {
      assert.equal(originalIntersection(cells[i].formula),formula);
      assert.equal(cells[i].value.value,value);
    }
    assert.equal(formulaIssue("="+formula),undefined);
    if (bad) {
      const error=formulaIssue(bad);
      assert.equal(error?.offset,at);
      assert.deepEqual(formulaCommit(bad),{action:"refuse",message:error.message});
    }
  });
}

test("XLSX-876 겹치는 사각형, 역방향, 연속 교집합과 따옴표",()=>{
  for (const [expr,end] of [
    ["SUM($C$3:$A$1 B1:D2)","SUM(B1:C2)"],
    ["SUM(A1:C3 B2:D4  C3:F8)","SUM(C3)"],
    ['SUM(A1:A3 B1:B3)&"A1 B2"','SUM(#NULL!)&"A1 B2"']
  ]) {
    const result=prepareIntersection(expr);
    assert.ok(result.endsWith(","+end+")"));
    assert.equal(originalIntersection(result),expr);
    const changed=result.slice(0,-1)+"+1)";
    assert.equal(originalIntersection(changed),changed);
  }
  for (const expr of ['"A1 B2"','"A""1 B2"',"\u0027A1 B2\u0027!A1","SUM(A1, B2)","A1 + B2","Table1[A1 B2]"])
    assert.equal(prepareIntersection(expr),expr);
  const xml='<c r="D1"><f t="shared" si="1">SUM(A1:B2 A2:B3)</f></c>';
  assert.equal(worksheetOptions(xml,true),xml);
});

test("XLSX-871~880 기존 함수의 생략 인수, 과학 표기, 오류 및 일반 텍스트 유지",()=>{
  for (const input of ["=IF(A1,,0)","=PI()","=1E-3*-2","=--A1","=IFERROR(#N/A,0)",'=SUM({-1,2;3,4})','=SUM({1E-3,"A,B";TRUE,#N/A})',"'=-","문자열"])
    assert.deepEqual(formulaCommit(input),{action:"accept"},input);
  for (const input of ["=SUM({A1,1})","=SUM({1+2,3})","='Sheet 1'A1","=SUM({1,,3})","=SUM({1,2;3,4)","=SUM(A1::B3)","=(A1+B2","=SUM((,A1))"])
    assert.equal(formulaCommit(input).action,"refuse",input);
});
