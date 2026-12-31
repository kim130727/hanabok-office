import test from "node:test";
import assert from "node:assert/strict";
import ExcelJS from "exceljs";
import {openWorkbook} from "@betteroffice/xlsx";
import {unzipSync,strFromU8} from "fflate";
import {externalCalls,readExternalIndex,assertExternalPreserved} from "../../src/adapters/office/xlsxExternalFunctions.js";
import {normalizeXlsxFormulaCaches} from "../../src/adapters/office/xlsxFormulaCaches.js";
import {checkOfficeSave} from "../../src/adapters/office/officeSaveGuard.js";
import {versionBook,sourceBytes,expected,encoded,put,protectedFormulas,entry,versionFunctions,mathPlan,readFormulaPreview}
  from "../../verification/office-oracle/xlsx-version-cases.mjs";

const original=await sourceBytes();
const bytes=await versionBook();
const saved=async data=>{
  const wb=new ExcelJS.Workbook();
  await wb.xlsx.load(data);
  return wb;
};

test("XLSX-781~790 함수 ID와 미지원 제공자의 수식 보존 및 실행 거부",async()=>{
  assert.equal(versionFunctions.length,10);
  for (const [i,e] of versionFunctions.entries()) assert.equal(e.id,"xlsx."+(781+i));
  const blocked=versionFunctions.filter(e=>e.arity==="external");
  assert.equal(blocked.length,5);
  const book=openWorkbook(original);
  try {
    const wb=await saved(bytes);
    for (const [i,e] of blocked.entries()) {
      assert.deepEqual(externalCalls(protectedFormulas[i]),[e.name]);
      assert.deepEqual(externalCalls('IF(FALSE,_xlfn.'+e.name.toLowerCase()+'(A1),0)'),[e.name]);
      assert.deepEqual(externalCalls('"'+e.name+'(A1)"'),[]);
      await assert.rejects(put(book,e.name,"A1",0,5),/실행할 수 없습니다/);
      assert.equal(wb.worksheets[1].getCell("A"+(i+1)).formula,protectedFormulas[i]);
    }
    assert.equal(checkOfficeSave(original,bytes,"xlsx"),null);
    book.editCell(1,0,0,"다른 값");
    assert.throws(()=>assertExternalPreserved(readExternalIndex(original),book.save()),/변경|중단/);
  } finally {book.dispose();}
});

test("XLSX-781~790 실제 WASM과 재열기 후 171개 결과 및 외부 연결 오류 캐시",async()=>{
  const reopened=openWorkbook(bytes);
  try {
    for (const data of [bytes,normalizeXlsxFormulaCaches(reopened.save())]) {
      const wb=await saved(data),sheet=wb.worksheets[0];
      let count=0;
      for (const [addr,rows] of Object.entries(expected)) {
        const anchor=sheet.getCell(addr);
        rows.forEach((row,i)=>row.forEach((value,j)=>{
          const cell=sheet.getCell(anchor.row+i,anchor.col+j);
          assert.ok(cell.formula,cell.address);
          assert.equal(cell.result??"",value,cell.address);
          count++;
        }));
      }
      assert.equal(count,171);
      assert.equal(sheet.getCell("S5").result,true);
      assert.equal(sheet.getCell("S6").result,true);
      assert.equal(sheet.getCell("S2").result,false);
      assert.equal(sheet.getCell("S5").formula,"ISERROR(R5)");
      assert.equal(sheet.getCell("R5").value.error,"#CONNECT!");
      assert.equal(sheet.getCell("R6").value.error,"#BLOCKED!");
      const xml=strFromU8(unzipSync(data)["xl/worksheets/sheet1.xml"]);
      for (const name of ["ENCODEURL","GROUPBY","PIVOTBY","TRIMRANGE"])
        assert.ok(xml.includes("_xlfn."+name+"("),name);
    }
  } finally {reopened.dispose();}
});

test("XLSX-781·790 문자열 인코딩, 오류·텍스트 구별과 입력 변경",async()=>{
  const book=openWorkbook(original);
  try {
    await put(book,"ENCODEURL",'"한글 ""A"" ~,!"',0,5);
    await put(book,"ENCODEURL","$A$1",1,5);
    await put(book,"ISERROR","$B1",2,5);
    book.editCell(0,0,0,"a b~%");
    book.editCell(0,0,1,"=1/0");
    const sheet=(await saved(book.save())).worksheets[0];
    assert.equal(sheet.getCell("F1").result,encoded('한글 "A" ~,!'));
    assert.equal(sheet.getCell("F2").result,encoded("a b~%"));
    assert.equal(sheet.getCell("F3").result,true);
    for (const f of ["ENCODEURL","ISERROR"]) for (const bad of ["SUM(A1)","$F$1","Sheet!A1","XFE1","A1:B1","A1,B2",'""&A1',""])
      assert.throws(()=>mathPlan(entry(f),bad,"F1"),f+" "+bad);
  } finally {book.dispose();}
});

test("XLSX-785~786 원래 값 변경, 없는 조합과 총계 제외",async()=>{
  const book=openWorkbook(original);
  try {
    book.editCell(0,3,2,"Y");
    await put(book,"GROUPBY","$A$1:$A$5,B1:B5,sum,0,0",0,5);
    await put(book,"PIVOTBY","A1:A5,C1:C5,B1:B5,SUM,0,0,,0",0,8);
    book.editCell(0,0,1,"12");
    const sheet=(await saved(book.save())).worksheets[0];
    assert.equal(sheet.getCell("G1").result,92);
    assert.equal(sheet.getCell("J2").result,62);
    assert.equal(sheet.getCell("J3").result??"","");
    assert.equal(sheet.getCell("K3").result,60);
    assert.match(sheet.getCell("J2").formula,/SUMIFS/);
  } finally {book.dispose();}
});

test("XLSX-785~787 잘못된 집계, 범위 크기, 순환, 기존 셀 보호",async()=>{
  const book=openWorkbook(original);
  try {
    for (const arg of ["A1:A5,B1:B5,PRODUCT,0,0","A1:A5,B1:B5,SUM,1,1","A1:A4,B1:B5,SUM,0,0",
      "A1:A257,B1:B257,SUM,0,0","A1:A6,B1:B6,SUM,0,0","A1:A5,C1:C5,SUM,0,0"])
      await assert.rejects(put(book,"GROUPBY",arg,0,5));
    const arg="A1:A5,B1:B5,SUM,0,0";
    await assert.rejects(put(book,"GROUPBY",arg,0,0,true),/순환/);
    await assert.rejects(put(book,"GROUPBY",arg,0,16383),/시트/);
    book.editCell(0,1,6,"보존");
    await assert.rejects(put(book,"GROUPBY",arg,0,5),/기존 내용/);
    await assert.rejects(put(book,"TRIMRANGE","A1:C5",0,5),/기존 내용/);
    const sh=(await saved(book.save())).worksheets[0];
    assert.equal(sh.getCell("F1").value,null);
    assert.equal(sh.getCell("G2").value,"보존");
    await assert.rejects(readFormulaPreview({readCells:async()=>({ok:true,version:2})},
      {target:{},version:1},entry("GROUPBY"),arg),/변경/);
  } finally {book.dispose();}
});

test("XLSX-787 행·열 방향, 내부 빈칸, 0과 빈 범위",async()=>{
  const book=openWorkbook(original);
  try {
    book.editCell(0,1,5,"0");
    book.editCell(0,3,6,"9");
    await put(book,"TRIMRANGE","E1:H5,3,3",0,9);
    await put(book,"TRIMRANGE","E1:H5,1,2",6,9);
    const sheet=(await saved(book.save())).worksheets[0];
    assert.equal(sheet.getCell("J1").result,0);
    assert.equal(sheet.getCell("K3").result,9);
    assert.equal(sheet.getCell("L9").result,9);
    assert.ok(sheet.getCell("L10").formula);
    assert.equal(sheet.getCell("M10").value,null);
    for (const bad of ["E1:E4","A1:C4,4","A1:C4,1,-1","A1:C4,0,0,0","A1:C999"])
      await assert.rejects(put(book,"TRIMRANGE",bad,0,20));
  } finally {book.dispose();}
});
