import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {openWorkbook} from "@betteroffice/xlsx";
import {optionBook} from "../../verification/office-oracle/write-xlsx-options.mjs";
import {cases,examples} from "../../verification/office-oracle/xlsx-option-cases.mjs";
import {optionCommit,optionFormula,originalOption} from "../../src/adapters/office/xlsxFormulaOptions.js";
import {prepareXlsxForEditing,normalizeXlsxFormulaCaches} from "../../src/adapters/office/xlsxFormulaCaches.js";
import {checkOfficeSave} from "../../src/adapters/office/officeSaveGuard.js";

const baseline=JSON.parse(await readFile(new URL("../../verification/office-oracle/xlsx-options-baseline.json",import.meta.url),"utf8"));
const {source,first,second}=await optionBook();
const path="xl/worksheets/sheet1.xml";
const xml=data=>strFromU8(unzipSync(data)[path]);
function address(row,col) {
  return (col<26?"":"A")+String.fromCharCode(65+col%26)+(row+1);
}
function read(book,a1) {
  const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
  const result=book.readCells({ranges:[{sheetId,range:{kind:"a1",a1}}]});
  assert.ok(result.ok);
  return result.ranges[0].cells.flat().map(c=>c.value.value);
}

test("XLSX-791~800 한국어 Excel 원식 135개와 배열·셀 결과 196개 대조",()=>{
  assert.equal(cases.length,135);
  assert.equal(baseline.cases.length,cases.length);
  for (const data of [first,second]) {
    assert.equal(checkOfficeSave(source,data,"xlsx"),null);
    const sheet=xml(data);
    assert.doesNotMatch(sheet,/hanabok\.xlsx\.options/);
    const style=x=>x.match(/<c r="Q1"[^>]* s="(\d+)"/)?.[1];
    const index=style(xml(source));
    assert.ok(index);
    assert.equal(style(sheet),index);
    const formats=bytes=>strFromU8(unzipSync(bytes)["xl/styles.xml"]).match(/<cellXfs\b[\s\S]*?<\/cellXfs>/)?.[0];
    assert.equal(formats(data),formats(source));
    const book=openWorkbook(prepareXlsxForEditing(data));
    try {
      let count=0;
      for (const [i,c] of cases.entries()) {
        const expected=baseline.cases[i];
        assert.equal(expected.address,c.address);
        assert.equal(expected.formula,"="+c.formula);
        const end=address(c.row+expected.rows-1,c.col+expected.cols-1);
        const values=read(book,c.address+":"+end);
        assert.deepEqual(values,expected.values,c.formula);
        count+=values.length;
      }
      assert.equal(count,196);
    } finally {book.dispose();}
  }
});

test("XLSX-791~793 동적 배열의 메타데이터 보존, 데이터 편집과 재계산",()=>{
  assert.equal(checkOfficeSave(first,second,"xlsx"),null);
  const parts=unzipSync(second);
  assert.match(strFromU8(parts["xl/metadata.xml"]),/name="XLDAPR"/);
  assert.equal(strFromU8(parts["xl/_rels/workbook.xml.rels"]).split("/sheetMetadata").length,2);
  assert.equal(strFromU8(parts["[Content_Types].xml"]).split("/xl/metadata.xml").length,2);
  assert.match(xml(second),/ref="H1:H3"/);
  assert.match(xml(second),/ref="N1:O5"/);
  const book=openWorkbook(prepareXlsxForEditing(second));
  try {
    book.editCell(0,2,0,"y");
    assert.deepEqual(read(book,"H1:H5"),["alpha","beta","y","delta","gamma"]);
    book.editCell(0,2,2,"12");
    assert.deepEqual(read(book,"K1"),[30]);
    assert.deepEqual(read(book,"N5:O5"),["y",30]);
  } finally {book.dispose();}
});

test("XLSX-794·795·799 역방향, 패턴과 참조 영역 번호 변경 후 원식 복원",()=>{
  const book=openWorkbook(prepareXlsxForEditing(first));
  try {
    book.editCell(0,2,1,"55");
    assert.deepEqual(read(book,"Q1"),[55]);
    book.editCell(0,0,0,"z");
    assert.deepEqual(read(book,"T1"),[3]);
    const variable=cases.find(c=>c.formula.endsWith(",1,2,C1)"));
    assert.deepEqual(read(book,variable.address),[55]);
    book.editCell(0,0,2,"1");
    assert.deepEqual(read(book,variable.address),[10]);
    const text=xml(normalizeXlsxFormulaCaches(book.save()));
    assert.doesNotMatch(text,/hanabok\.xlsx\.options/);
    assert.match(text,/<f>_xlfn\.XLOOKUP\([^<]*<\/f><v>55<\/v>/);
    assert.match(text,/INDEX\(\(A1:B2,A3:B5\),1,2,C1\)/);
  } finally {book.dispose();}
});

test("XLSX-794~799 유효한 단순 참조만 변환하고 편집한 분기는 유지",()=>{
  for (const f of [examples[3],examples[4],examples[8],'MATCH(20,A1:A5,-1)',
    'XLOOKUP("a,b",A1:A3,B1:B3,"a""b",0,-1)','XMATCH("~*",A1:A5,2,-1)']) {
    assert.equal(optionCommit("="+f).action,"replace",f);
    const wrapped=optionFormula(f,true);
    assert.notEqual(wrapped,f);
    assert.equal(originalOption(wrapped),f);
    assert.equal(optionFormula(wrapped),wrapped);
    const edited=wrapped.slice(0,-1)+"+1)";
    assert.equal(originalOption(edited),edited);
  }
  for (const f of ['XLOOKUP(A1,A2:A4,B2:B4,"none",0,1)','XLOOKUP(A1,A2:A4,B2:B3,,0,-1)',
    'XMATCH("x",A1:A5000,2)','XMATCH("x",Other!A1:A3,2)','XMATCH("x",A1:XFD1,2)',
    'INDEX((A1:A2,B1:B2),SUM(A1),1,1)','"XMATCH(1,A1:A3,2)"','IF(FALSE,INDEX((A1,A2),1,1,2),INDEX(A2,1,1))',
    'XMATCH("unterminated,A1:A5,2)','XMATCH("x",A1:A3,2)+1','OFFSET(A1,-1,0)'])
    assert.deepEqual(optionCommit("="+f),{action:"accept"},f);
  assert.deepEqual(optionCommit('XMATCH("a*",A1:A5,2)'),{action:"accept"});
});

test("XLSX-791~793 기존 메타데이터와 레거시 배열 수식을 덮어쓰지 않음",()=>{
  const parts=unzipSync(source);
  parts[path]=strToU8(xml(first));
  const dynamic=strFromU8(parts[path]).replaceAll(' cm="1"','');
  parts[path]=strToU8(dynamic);
  const legacy=zipSync(parts);
  assert.equal(xml(normalizeXlsxFormulaCaches(legacy)),dynamic);
  parts["xl/metadata.xml"]=strToU8('<metadata><metadataTypes count="1"><metadataType name="OTHER"/></metadataTypes></metadata>');
  parts[path]=strToU8(dynamic.replaceAll(/<f t="array" ref="[^"]+">/g,"<f>"));
  const foreign=zipSync(parts);
  assert.equal(normalizeXlsxFormulaCaches(foreign),foreign);
});
