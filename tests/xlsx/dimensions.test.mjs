import test from "node:test";
import assert from "node:assert/strict";
import {openWorkbook} from "@betteroffice/xlsx";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {dimensionBook} from "../../verification/office-oracle/write-xlsx-dimensions.mjs";
import {changeDimensions,columnName,lineBounds,parseSize} from "../../src/adapters/office/xlsxDimensions.js";
import {checkOfficeSave} from "../../src/adapters/office/officeSaveGuard.js";

const {source,first,second}=await dimensionBook();
const path="xl/worksheets/sheet1.xml";
const xml=bytes=>strFromU8(unzipSync(bytes)[path]);
const change=(bytes,axis,range,value)=>changeDimensions(bytes,"크기",{
  axis,range,value,mode:!range?"standard":value===undefined?"show":"size"
});
function fixture(body) {
  const parts=unzipSync(source);
  parts[path]=strToU8('<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'+body+'</worksheet>');
  return zipSync(parts);
}

test("XLSX-831~838 WASM 재저장 후 수식, 크기, 숨김, 참조 유지",()=>{
  for (const [bytes,total] of [[first,28],[second,38]]) {
    assert.equal(checkOfficeSave(source,bytes,"xlsx"),null);
    const book=openWorkbook(bytes);
    try {
      const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
      const grid=book.readCells({ranges:[{sheetId,range:{kind:"a1",a1:"A1:G7"}}]}).ranges[0].cells;
      assert.equal(grid[0][6].formula,"SUM(A1:A7)");
      assert.equal(grid[0][6].value.value,total);
      assert.equal(grid[5][6].value.value,"참조 유지");
      assert.equal(grid[2][2].value.value,60);
      const s=xml(bytes);
      assert.match(s,/<sheetFormatPr\b(?=[^>]* defaultRowHeight="18")(?=[^>]* defaultColWidth="15")/);
      assert.match(s,/<row\b(?=[^>]* r="2")(?=[^>]* hidden="1")/);
      assert.match(s,/<row\b(?=[^>]* r="3")(?=[^>]* ht="30")/);
      assert.match(s,/<col\b(?=[^>]* min="3")(?=[^>]* width="20")/);
      assert.match(s,/<col\b(?=[^>]* min="6")(?=[^>]* width="21")/);
    } finally {book.dispose();}
  }
});

test("XLSX-831~832 숨김 해제 시 열 구간 분리, 양수 크기, 스타일 및 다른 파트 보존",()=>{
  const before=fixture('<cols><col min="2" max="6" width="16" hidden="true" style="1"></col></cols><sheetData><row r="1" hidden="1" ht="24"/><row r="2" hidden="1" ht="0" customHeight="1"/></sheetData>');
  const after=change(change(before,"column","E:C"),"row","2:1");
  assert.match(xml(after),/<col min="2" max="2" width="16" hidden="true" style="1"\/><col min="3" max="5" width="16" style="1"\/><col min="6" max="6" width="16" hidden="true" style="1"\/>/);
  assert.match(xml(after),/<row r="1" ht="24"\/><row r="2"\/>/);
  assert.equal(change(after,"column","C:E"),after);
  const a=unzipSync(before),b=unzipSync(after);
  delete a[path];
  delete b[path];
  assert.deepEqual(a,b);
});

test("XLSX-833~836 빈 행과 열을 순서대로 삽입하고 기존 데이터와 비대상 속성 유지",()=>{
  const before=fixture('<cols><col min="3" max="3" width="8" bestFit="1" style="1"/></cols><sheetData><row r="3" hidden="1"><c r="C3"><v>1</v></c></row><row r="8"/></sheetData>');
  const after=xml(change(change(before,"row","2:5",22.5),"column","A:F",11));
  assert.deepEqual([...after.matchAll(/<row r="(\d+)"/g)].map(m=>m[1]),["2","3","4","5","8"]);
  assert.equal(after.match(/ht="22.5"/g).length,4);
  assert.equal(after.match(/width="11"/g).length,3);
  assert.match(after,/<row r="3" hidden="1"[^>]*><c r="C3"><v>1<\/v><\/c>/);
  assert.match(after,/<col min="3" max="3" width="11" style="1"/);
  assert.doesNotMatch(after,/bestFit/);
});

test("XLSX-837~840 빈 시트 기본값과 마지막 행 및 열",()=>{
  let bytes=fixture("<sheetData/>");
  for (const args of [["column","XFD",255],["row","1048576",409],["column",null,12],["row",null,16]])
    bytes=change(bytes,...args);
  assert.match(xml(bytes),/<sheetFormatPr defaultRowHeight="16" defaultColWidth="12" customHeight="1"\/><cols><col min="16384" max="16384" width="255"[^>]*\/><\/cols><sheetData><row r="1048576" ht="409"/);
  for (const n of [1,26,27,702,703,16384]) assert.deepEqual(lineBounds("column",columnName(n)),[n,n]);
  assert.equal(columnName(16384),"XFD");
});

test("XLSX-831~840 보호, 중복 정의, 잘못된 범위와 크기 거부",()=>{
  for (const a of ["0","1048577","1:3:4","1,3"]) assert.throws(()=>lineBounds("row",a));
  for (const a of ["XFE","A0","A:B,C",""]) assert.throws(()=>lineBounds("column",a));
  for (const v of [0,-1,NaN,Infinity,256]) assert.throws(()=>parseSize("column",v));
  assert.throws(()=>change(source,"row","1:4097",20),/4,096/);
  assert.throws(()=>change(fixture('<sheetData/><sheetProtection sheet="1"/>'),"row","1",21),/보호/);
  assert.throws(()=>change(fixture('<sheetFormatPr zeroHeight="1"/><sheetData/>'),"row","3"),/숨겨/);
  assert.throws(()=>change(fixture('<cols><col min="1" max="4"/><col min="4" max="7"/></cols><sheetData/>'),"column","D",13),/겹쳐/);
});

test("XLSX-833~838 다른 네임스페이스의 확장 정보와 접두사 보존",()=>{
  const extension='<extLst><ext uri="test"><sheetData xmlns="urn:other"><row r="1"/></sheetData></ext></extLst>';
  const before=fixture('<x:sheetData xmlns:x="http://schemas.openxmlformats.org/spreadsheetml/2006/main"/>'+extension);
  const after=change(before,"row","1",22);
  assert.ok(xml(after).includes(extension));
  const withDefaults=change(change(after,"column","D",10),"row",null,19);
  assert.match(xml(withDefaults),/<sheetFormatPr [^>]*\/><cols><col min="4"/);
  assert.match(xml(after),/<x:row r="1" ht="22" customHeight="1"\/><\/x:sheetData>/);
  assert.throws(()=>change(fixture("<sheetData/><sheetData/>"),"row","1",22),/중복/);
});
