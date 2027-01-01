import test from "node:test";
import assert from "node:assert/strict";
import {strFromU8,unzipSync} from "fflate";
import {openWorkbook} from "@betteroffice/xlsx";
import {exercise} from "../../verification/office-oracle/write-xlsx-formula-editor.mjs";
import {multiline} from "../../verification/office-oracle/xlsx-formula-editor-cases.mjs";
import {changeSeparator,cycleReference,formulaContext,insertText,sheetReference,traceError} from "../../src/adapters/office/xlsxFormulaEditor.js";
import {checkOfficeSave} from "../../src/adapters/office/officeSaveGuard.js";

const {source,first,second}=await exercise();
const xml=bytes=>strFromU8(unzipSync(bytes)["xl/worksheets/sheet1.xml"]).replaceAll("&apos;","'");
const context=(s,at)=>formulaContext(s,at??s.length-1);
test("XLSX-931 수식 줄바꿈과 재열기",()=>{
  assert.deepEqual(insertText("=SUM(1, 2)",7,8,"\n"),{text:"=SUM(1,\n2)",start:8,end:8});
  for (const bytes of [first,second]) {
    assert.equal(checkOfficeSave(source,bytes,"xlsx"),null);
    assert.ok(xml(bytes).includes("<f>"+multiline.slice(1)+"</f>"));
  }
});
test("XLSX-932 문자열, 시트 이름, 겹괄호와 미완성 입력의 짝",()=>{
  const s="=IF(A1,SUM(1,2),\"a)\"\"(\")";
  assert.deepEqual(context(s,s.indexOf("1,2")).pair,[s.indexOf("(1"),s.indexOf("2)")+1]);
  assert.deepEqual(context(s).pair,[3,s.length-1]);
  assert.equal(context("=SUM('한(글'!A1").pair,null);
  assert.equal(context('="()"').pair,null);
});
test("XLSX-933 커서가 있는 함수 식별",()=>{
  const s="=IF(🤔,sum(A1,A2),0)";
  assert.equal(context(s,s.indexOf("A2")).name,"SUM");
  assert.equal(context(s).name,"IF");
  assert.equal(context("=_xlfn.XLOOKUP(A1,B1:B2,C1:C2)").name,"XLOOKUP");
});
test("XLSX-934 인수 이동은 중첩 함수와 문자열 및 빈 인수를 보존",()=>{
  const s='=IF(SUM(1,2), "가,나", )';
  const {args,index}=context(s);
  assert.deepEqual(args.map(a=>s.slice(a.start,a.end)),["SUM(1,2)",'"가,나"',""]);
  assert.equal(index,2);
  assert.equal(formulaContext("=SUM(1;2;3)",7,";").args.length,3);
});
test("XLSX-935 F4 범위 네 상태와 참조 이외의 원문 보존",()=>{
  const source='=SUM(\'지점 1\'!A1:B2,"C3",LOG10(3))';
  let d={text:source,start:source.indexOf("A1"),end:source.indexOf("A1")};
  for (const ref of ["$A$1:$B$2","A$1:B$2","$A1:$B2","A1:B2"]) {
    d=cycleReference(d.text,d.start,d.end);
    assert.equal(d.text.slice(d.start,d.end),ref);
    assert.equal(d.text,source.replace("A1:B2",ref));
  }
  assert.throws(()=>cycleReference(source,source.indexOf("C3"),source.length),/주소/);
});
test("XLSX-936 타 시트 참조, 이름 이스케이프, 원본 변경 후 계산",()=>{
  assert.equal(sheetReference("O'Brien","$b$2:c4"),"'O''Brien'!$B$2:C4");
  assert.throws(()=>sheetReference("Data","A1+1"));
  assert.match(xml(first),/<v>46<\/v>/);
  assert.match(xml(second),/<v>56<\/v>/);
});
test("XLSX-937 직접 표시 수식은 원문과 동일",()=>{
  const book=openWorkbook(first);
  try {
    const cell=book.readCells({ranges:[{sheetId:"sheet:0",range:{kind:"a1",a1:"B1"}}]}).ranges[0].cells[0][0];
    assert.equal("="+cell.formula,multiline);
  } finally {book.dispose();}
});
test("XLSX-938 계산 결과와 오류의 표시 텍스트",()=>{
  const book=openWorkbook(second);
  try {
    const cells=book.readCells({ranges:[{sheetId:"sheet:0",range:{kind:"a1",a1:"B1:D1"}}]}).ranges[0].cells[0];
    assert.deepEqual(cells.map(c=>c.displayText),["56","#DIV/0!","#DIV/0!"]);
  } finally {book.dispose();}
});
test("XLSX-939 오류 원인 셀 추적, 순환 종료와 큰 범위 제한",async()=>{
  const sheets=[{sheetId:"one",name:"Data"},{sheetId:"two",name:"O'Brien"}];
  const read=async ranges=>ranges.map(({range:{a1}})=>({formula:a1==="C1"?"'O''Brien'!$D$2":"D2",value:{kind:a1==="B1"?"number":"error"}}));
  const follow=f=>traceError(f,"one","A1",sheets,read);
  assert.deepEqual(await follow('=SUM(B1:C1)+"E1"'),{sheetId:"two",point:{row:1,col:3}});
  await assert.rejects(follow("=SUM(A1:A10000)"),/64셀/);
  await assert.rejects(follow("=A1+1"),/없습니다/);
});
test("XLSX-940 인수 구분자 전환 왕복, 리터럴·상수·인용 참조 보존",()=>{
  const s='=IF(A1,"a,b;",SUM({1,2;3,4},\'a,b\'!B2))';
  const local=changeSeparator(s,",",";");
  assert.equal(local,'=IF(A1;"a,b;";SUM({1,2;3,4};\'a,b\'!B2))');
  assert.equal(changeSeparator(local,";",","),s);
  assert.ok(xml(second).includes("<f>SUM(A1,2)</f><v>12</v>"));
});
