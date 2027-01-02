import test from "node:test";
import assert from "node:assert/strict";
import {strFromU8,unzipSync} from "fflate";
import {openWorkbook} from "@betteroffice/xlsx";
import {movedBook} from "../../verification/office-oracle/write-xlsx-reference-move.mjs";
import {cases,gridCases} from "../../verification/office-oracle/xlsx-reference-move-cases.mjs";
import {shiftPlan,rewriteRefs} from "../../src/adapters/office/xlsxShiftPlan.js";
import {prepareIntersection,originalIntersection} from "../../src/adapters/office/xlsxFormulaSyntax.js";
import {prepareXlsxForEditing} from "../../src/adapters/office/xlsxFormulaCaches.js";
import {checkOfficeSave} from "../../src/adapters/office/officeSaveGuard.js";

const {source,stages,first,second}=await movedBook();
const xml=(data,index=1)=>strFromU8(unzipSync(data)["xl/worksheets/sheet"+index+".xml"]).replaceAll("&apos;","'");
const row=shiftPlan({command:"xlsx.845",range:"8"});
const col=shiftPlan({command:"xlsx.846",range:"H"});
function read(book,sheetId,a1) {
  return book.readCells({ranges:[{sheetId,range:{kind:"a1",a1}}]}).ranges[0].cells[0][0];
}

for (const [id,start,end,description] of [
  [881,0,1,"행 상대"],[882,1,3,"열 상대와 두 축 복사"],[883,3,5,"두 축 고정"],
  [884,5,7,"행 고정"],[885,7,9,"열 고정"]
]) {
  test("XLSX-"+id+" "+description+" 및 WASM 채우기 대조",()=>{
    // H is duplicated after row 8. Original I:L cells shift right
    // without an extra fill, so compare those at their pre-insertion column.
    const paths={
      H9:["H8","H9"],I8:["H8","I8"],I9:["H8","H9","I9"],
      I5:["H5","I5"],J9:["I8","I9"],I6:["H6","I6"],K9:["J8","J9"],
      I7:["H7","I7"],L9:["K8","K9"]
    };
    const book=openWorkbook(prepareXlsxForEditing(source));
    try {
      const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
      for (const [address,formula,value] of cases.slice(start,end)) {
        const path=paths[address];
        for (let i=1;i<path.length;i++) book.fillRange(0,path[i-1],path[i-1]+":"+path[i]);
        const cell=read(book,sheetId,path.at(-1));
        assert.equal(cell.formula,formula,address);
        assert.equal(cell.value.value,value);
      }
    } finally {book.dispose();}
  });
}

test("XLSX-886~887 시트명 인용과 삭제 참조의 오류 전파",()=>{
  assert.ok(xml(stages[0]).includes("<f>'Kim''s Data'!$A$1+1</f><v>14</v>"));
  assert.ok(xml(stages[0]).includes("<f>Gone!A1+1</f>"));
  assert.ok(xml(stages[1]).includes('<c r="E2" t="e"><f>#REF!+1</f><v>#REF!</v>'));
  assert.ok(!xml(stages[1]).includes("Gone!"));
});

test("XLSX-888~889 전체 행 삽입과 열 삭제 후 같은 시트와 다른 시트의 범위",()=>{
  assert.ok(xml(stages[2],2).includes("<f>SUM($A$1:$C$4)</f><v>45</v>"));
  assert.ok(xml(stages[2]).includes("<f>SUM(Grid!A1:C4)</f><v>45</v>"));
  assert.ok(xml(stages[3],2).includes("<f>SUM($A$1:$B$4)</f><v>30</v>"));
  assert.ok(xml(stages[3]).includes("<f>SUM(Grid!A1:B4)</f><v>30</v>"));
});

test("XLSX-890 행·열 경계를 넘은 참조만 오류로 바꾸고 절대 참조와 문자열 유지",()=>{
  assert.equal(rewriteRefs('Other!A1048576+Other!A$1048576+A1',row,"Data",true,1),'Other!#REF!+Other!A$1048576+A2');
  assert.equal(rewriteRefs('XFD1+A1+"XFD1"+XFE1',col,"Data",true,1),'#REF!+B1+"XFD1"+XFE1');
  assert.equal(rewriteRefs("SUM(A1048575:A1048576)",row,"Data",false,1),"SUM(A1048576:#REF!)");
  assert.equal(rewriteRefs("XFD1+$XFD1",col,"Data",false,1),"#REF!+$XFD1");
  assert.equal(rewriteRefs("A1+$A$1",row,"Data",false,-1),"#REF!+$A$1");
});

test("XLSX-881~885 교집합은 원본 범위마다 상대 좌표를 다시 계산",()=>{
  const expression="SUM(A1:B3 A$2:A4)";
  const moved=rewriteRefs(prepareIntersection(expression),row,"Data",true,1);
  assert.equal(originalIntersection(moved),"SUM(A2:B4 A$2:A5)");
  assert.ok(moved.endsWith(",SUM(A2:A4))"));
  assert.equal(rewriteRefs('IF(A1>0,"A1 B2",LOG10(B1))',row,"Data",true,1),'IF(A2>0,"A1 B2",LOG10(B2))');
});

test("XLSX-881~890 두 번 저장한 뒤 17개 수식과 참조 결과 재조회",()=>{
  for (const [stage,bytes] of [first,second].entries()) {
    assert.equal(checkOfficeSave(source,bytes,"xlsx"),null);
    assert.ok(!xml(bytes).includes("hanabok.xlsx.intersect"));
    const book=openWorkbook(prepareXlsxForEditing(bytes));
    try {
      book.recalculate();
      const sheets=book.readCells({ranges:[]}).sheets;
      assert.deepEqual(sheets.map(s=>s.name),["Data","Grid","Kim's Data"]);
      for (const [i,list] of [cases,gridCases].entries()) for (const [address,formula,v1,v2] of list) {
        const cell=read(book,sheets[i].sheetId,address);
        assert.equal(originalIntersection(cell.formula),formula,address);
        assert.equal(cell.value.value,stage?v2:v1,address);
        if (v1==="#REF!") assert.equal(cell.value.kind,"error");
      }
    } finally {book.dispose();}
  }
});
