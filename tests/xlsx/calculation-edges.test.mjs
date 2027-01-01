import test from "node:test";
import assert from "node:assert/strict";
import {strFromU8,unzipSync} from "fflate";
import {openWorkbook} from "@betteroffice/xlsx";
import {edgeBook} from "../../verification/office-oracle/write-xlsx-calculation-edges.mjs";
import {cases} from "../../verification/office-oracle/xlsx-calculation-edges-cases.mjs";
import {prepareXlsxForEditing,normalizeXlsxFormulaCaches} from "../../src/adapters/office/xlsxFormulaCaches.js";
import {formulaCommit,optionFormula,originalOption,worksheetOptions} from "../../src/adapters/office/xlsxFormulaOptions.js";
import {formulaIssue} from "../../src/adapters/office/xlsxFormulaSyntax.js";
import {checkOfficeSave} from "../../src/adapters/office/officeSaveGuard.js";

const {source,first,second}=await edgeBook();
const sheet=bytes=>strFromU8(unzipSync(bytes)["xl/worksheets/sheet1.xml"]).replaceAll("&quot;",'"');
function read(book) {
  const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
  return book.readCells({ranges:[{sheetId,range:{kind:"a1",a1:"B1:B25"}}]}).ranges[0].cells.map(row=>row[0]);
}
function reopened(bytes) {
  const book=openWorkbook(prepareXlsxForEditing(bytes));
  try {
    book.recalculate();
    return read(book);
  } finally {book.dispose();}
}
const stages=[reopened(first),reopened(second)];
for (const [id,description,rows] of [
  [891,"빈 셀의 산술과 ISBLANK",[1,18]],
  [892,"수식의 빈 문자열은 빈 셀과 다르게 처리",[2,19]],
  [893,"텍스트 숫자와 천 단위 구분, 변환 실패",[3,17]],
  [894,"논리 값 산술과 범위 합계의 형식 구분",[4,22]],
  [895,"영 분모 오류와 종속 수식 복구",[5,11,12]],
  [896,"정의되지 않은 이름과 조건 분기",[6]],
  [897,"삭제된 참조와 조건 분기",[7]],
  [898,"수치 오버플로, 유효한 큰 결과, 0의 거듭제곱",[8,13,14,20,25]],
  [899,"배열의 높이 불일치와 일치하는 분기로 전환",[9,21]],
  [900,"오류 전파와 IF 및 IFERROR 단락 평가",[10,15,16,23,24]]
]) {
  test("XLSX-"+id+" "+description,()=>{
    for (const row of rows) for (const [stage,cells] of stages.entries()) {
      const [formula,v1,v2]=cases[row-1];
      const expected=stage?v2:v1;
      const cell=cells[row-1];
      assert.equal(originalOption(cell.formula),formula);
      assert.deepEqual(cell.value,{kind:typeof expected==="string"?"error":typeof expected==="boolean"?"bool":"number",value:expected},formula);
    }
  });
}

test("XLSX-891~900 원문과 XML 캐시 타입 보존 및 변환 중복 방지",()=>{
  for (const [stage,bytes] of [first,second].entries()) {
    assert.equal(checkOfficeSave(source,bytes,"xlsx"),null);
    const xml=sheet(bytes);
    assert.ok(!xml.includes("hanabok.xlsx.options"));
    for (const [i,[formula,v1,v2]] of cases.entries()) {
      const value=stage?v2:v1;
      const cell=xml.split('<c r="B'+(i+1)+'"')[1].split("</c>")[0];
      if (typeof value==="string") assert.ok(cell.includes('t="e"'));
      if (typeof value==="boolean") assert.ok(cell.includes('t="b"'));
      assert.ok(cell.includes("<f>"+formula+"</f><v>"+(typeof value==="boolean"?Number(value):value)+"</v>"),formula);
    }
    const ready=prepareXlsxForEditing(bytes);
    assert.equal(prepareXlsxForEditing(ready),ready);
    assert.equal(sheet(normalizeXlsxFormulaCaches(ready)),xml);
  }
});

test("XLSX-898 입력 수치 한계와 수식 결과 한계 구분",()=>{
  for (const input of ["=1E308","=-1E+309","=SUM(1,2e400)","=IF(FALSE,1e999,1)"]) {
    assert.equal(formulaCommit(input).action,"refuse",input);
    assert.match(formulaIssue(input).message,/숫자 범위/);
  }
  for (const input of ["=9.99999999999999E307","=10^308",'="1E308"',"='1E308'!A1","=1E-308"])
    assert.equal(formulaCommit(input).action,"accept",input);
});

test("XLSX-893~900 보정 범위를 스칼라로 한정하고 수정된 분기와 공유 수식 유지",()=>{
  for (const f of ['"1,200"+3','0^0','A1^B2','POWER($A$1,-1)','IFERROR(0^0,4)','IF(TRUE,5,0^0)']) {
    const edited=optionFormula(f);
    assert.notEqual(edited,f);
    assert.equal(optionFormula(edited),edited);
    assert.equal(originalOption(edited),f);
    const altered=edited.slice(0,-1)+"+1)";
    assert.equal(originalOption(altered),altered);
  }
  for (const f of ['"0^0"','"1,200"&"달러"','"1,23"+3',"RAND()^0","A1^2","2^3^2","SUM(A1:A2)^0","INDIRECT(A1)^0"])
    assert.equal(optionFormula(f),f);
  const xml='<c r="B1"><f t="shared" si="0">A1^0</f></c>';
  assert.equal(worksheetOptions(xml,true),xml);
});

test("XLSX-900 같은 핸들에서 분기 재선택 및 종속 오류 재발",()=>{
  const book=openWorkbook(prepareXlsxForEditing(second));
  try {
    book.editCell(0,4,0,"0");
    book.editCell(0,12,0,"0");
    book.editCell(0,13,0,"0");
    const cells=read(book);
    for (const row of [5,6,7,9,10,11,12,13,14,23,24,25])
      assert.equal(cells[row-1].value.value,cases[row-1][1],"B"+row);
  } finally {book.dispose();}
});
