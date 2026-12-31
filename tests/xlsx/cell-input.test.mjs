import test from "node:test";
import assert from "node:assert/strict";
import {openWorkbook} from "@betteroffice/xlsx";
import {unzipSync,strFromU8} from "fflate";
import {parseCellInput} from "../../src/adapters/office/xlsxCellInput.js";
import {inputBook} from "../../verification/office-oracle/write-xlsx-cell-input.mjs";
import {samples,comma,space} from "../../verification/office-oracle/xlsx-cell-input-cases.mjs";
import {checkOfficeSave} from "../../src/adapters/office/officeSaveGuard.js";

const {source,first,second} = await inputBook();
const sheet = data => strFromU8(unzipSync(data)["xl/worksheets/sheet1.xml"]);
const convert = (input,options) => parseCellInput(input,options).input ?? input;

test("XLSX-801~810 셀 타입과 원식 저장, WASM 재열기 및 다시 저장", () => {
  for (const bytes of [first,second]) {
    assert.equal(checkOfficeSave(source,bytes,"xlsx"),null);
    const wb = openWorkbook(bytes);
    try {
      const sheetId = wb.readCells({ranges:[]}).sheets[0].sheetId;
      const data = wb.readCells({ranges:[{sheetId,range:{kind:"a1",a1:"A1:B"+samples.length}}]});
      assert.ok(data.ok);
      const cells = data.ranges[0].cells;
      samples.forEach(([input,kind,value],i) => {
        const actual = cells[i][0].value;
        assert.deepEqual([actual.kind,actual.value ?? null],[kind,value],"A"+(i+1)+" "+input);
      });
      assert.deepEqual(cells.slice(0,4).map(r=>r[1].value.value),["00019","=1+1","TRUE",123]);
      assert.equal(cells[3][1].displayText,"00123");
    } finally {wb.dispose();}
  }
});

test("XLSX-801~804 정수의 15자리 경계, 부호와 지수", () => {
  for (const n of ["0","-123456789012345","1E-3","1.25e+3","0.125"]) {
    assert.equal(convert(n),n);
    assert.ok(!parseCellInput(n).precision);
  }
  for (const n of ["+012","00123","-0000","1e400","1e-400"]) assert.equal(convert(n),"'"+n);
  for (const n of ["1234567890123456","-9007199254740993"," 12345678901234567890 ","1,234,567,890,123,456"]) {
    assert.equal(convert(n),"'"+n);
    assert.ok(parseCellInput(n).precision);
  }
  assert.equal(convert("1,25e+3",comma),"1.25e+3");
});

test("XLSX-805~806 소수와 천 단위 구분자, 공백, 잘못된 그룹", () => {
  assert.equal(convert("1,234"),"1234");
  assert.equal(convert("1,234",comma),"1.234");
  assert.equal(convert(",5",comma),"0.5");
  assert.equal(convert("-1.234.567,89",comma),"-1234567.89");
  for (const sep of [" ","\u00a0","\u202f"]) assert.equal(convert("1"+sep+"234,5",space),"1234.5");
  for (const n of ["1.23,56","1,2.3","1..234","1,2,3","1 23","1,234.50"]) assert.equal(convert(n,comma),"'"+n);
  assert.equal(convert("1,123",{decimal:".",group:""}),"'1,123");
  for (const input of ["2027-01-01","12:30","ABC","12%","=SUM(A1,A2)","'12,3"]) {
    assert.equal(parseCellInput(input,comma).action,"accept");
  }
});

test("XLSX-807~810 논리, 텍스트, 빈 셀, 빈 문자열 및 작은따옴표를 OOXML에서 구분", () => {
  for (const bytes of [first,second]) {
    const xml = sheet(bytes);
    assert.match(xml,/<c r="A7" t="b"><v>1<\/v>/);
    assert.match(xml,/<c r="A8" t="inlineStr"><is><t[^>]*>=1\+1<\/t>/);
    assert.match(xml,/<c r="A9" t="str"><f>&quot;&quot;<\/f><v><\/v>/);
    assert.match(xml,/<c r="A10" t="inlineStr"><is><t[^>]*>&apos;원문<\/t>/);
    assert.match(xml,/<c r="A12" t="inlineStr"><is><t[^>]*><\/t>/);
    assert.doesNotMatch(xml,/<c r="A13"/);
    assert.equal(xml.match(/<f>/g)?.length,2);
  }
});
