import test from "node:test";
import assert from "node:assert/strict";
import {openWorkbook} from "@betteroffice/xlsx";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {rangeBook} from "../../verification/office-oracle/write-xlsx-ranges.mjs";
import {rectangle,editSteps,selectionText} from "../../src/adapters/office/xlsxRangeEdit.js";
import {lineSteps,clearAnnotation} from "../../src/adapters/office/xlsxRangeParts.js";
import {checkOfficeSave} from "../../src/adapters/office/officeSaveGuard.js";

const {source,first,second}=await rangeBook();
const sheet="xl/worksheets/sheet1.xml";
const rels="xl/worksheets/_rels/sheet1.xml.rels";
const xml=(data,path)=>strFromU8(unzipSync(data)[path]);

test("XLSX-821~830 WASM 재열기와 재저장 후 셀 내용과 참조 수식 재계산",()=>{
  for (const data of [first,second]) {
    assert.equal(checkOfficeSave(source,data,"xlsx"),null);
    const book=openWorkbook(data);
    try {
      const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
      const grid=book.readCells({ranges:[{sheetId,range:{kind:"a1",a1:"A1:G5"}}]}).ranges[0].cells;
      assert.equal(grid[1][0].value.value,"첫줄\n다음");
      for (const row of [1,2]) for (const col of [1,2]) assert.equal(grid[row][col].value.value,12);
      assert.equal(grid[0][6].formula,"SUM(B2:C3)");
      assert.equal(grid[0][6].value.value,48);
      assert.equal(grid[1][6].formula,"D4+F5");
      assert.equal(grid[1][6].value.value,0);
      assert.equal(grid[0][3].value.value,"표시 D1");
      assert.equal(grid[0][4].value.value,"표시 E1");
      assert.equal(grid[4][0].value.value,19);
      assert.ok(grid[3].every(c=>c.value.kind==="empty"));
      assert.ok(grid.every(row=>row[5].value.kind==="empty"));
      assert.doesNotMatch(xml(data,sheet),/<c r="(?:Z4|F100)"[^>]*><v>/);
    } finally {book.dispose();}
  }
});

test("XLSX-821~824 줄바꿈과 0으로 시작하는 문자열, 명시적 수식 문자열 보호",()=>{
  const fill=value=>editSteps("s",rectangle("D2:E3"),"fill",value);
  const lines=fill("가\r\n나");
  assert.equal(lines[0].inputs[1][1],"가\n나");
  assert.equal(lines[1].patch.textWrapping,"wrap");
  assert.deepEqual(fill("001")[0].inputs,[["'001","'001"],["'001","'001"]]);
  assert.equal(fill("'=1+2")[0].inputs[0][1],"'=1+2");
  assert.throws(()=>fill("=A1+1"),/동일한 값/);
  assert.throws(()=>fill(""),/입력할 값/);
  assert.throws(()=>fill("x".repeat(32768)),/너무 깁니다/);
});

test("XLSX-824·825 역방향 선택 정규화, 불연속 및 범위 초과 거부",()=>{
  assert.equal(selectionText({anchor:{row:3,col:26},focus:{row:1,col:25}}),"Z2:AA4");
  assert.equal(rectangle("$C$3:b2").a1,"B2:C3");
  assert.equal(rectangle("XFD1048576").count,1);
  for (const bad of ["A1,B2","A1:B2;C3","A1 B2","A1:B2:C3","XFE1","A1048577","Sheet2!A1","A0"])
    assert.throws(()=>rectangle(bad));
  assert.throws(()=>editSteps("s",rectangle("A1:XFD1048576"),"format"),/4,096/);
});

test("XLSX-826~828 실제 저장 셀만 지우고 다른 시트, 기존 서식 및 참조 유지",()=>{
  assert.deepEqual(lineSteps(source,"편집","s",rectangle("D4"),"row").map(s=>s.target.range.a1),["A4:F4","Z4"]);
  assert.deepEqual(lineSteps(source,"편집","s",rectangle("F5"),"column").map(s=>s.target.range.a1),["F1:F5","F100"]);
  assert.throws(()=>lineSteps(source,"편집","s",rectangle("XFD5"),"column"),/내용/);
  assert.match(xml(first,sheet),/<c r="D4" s="\d+"/);
  assert.match(xml(first,sheet),/<c r="F5" s="\d+"/);
  assert.match(xml(first,sheet),/<c r="E1" s="1"/);
  assert.doesNotMatch(xml(first,sheet),/<c r="D1" s="1"/);
  assert.match(xml(first,"xl/styles.xml"),/wrapText="1"/);
});

test("XLSX-829·830 선택 메모와 연결된 VML 도형만 제거, 링크 관계와 텍스트 보존",()=>{
  const note=clearAnnotation(source,"편집",rectangle("D1"),"note");
  assert.equal(xml(note,sheet),xml(source,sheet));
  assert.equal(xml(note,rels),xml(source,rels));
  for (const data of [note,first,second]) {
    const comments=xml(data,"xl/comments1.xml");
    assert.doesNotMatch(comments,/메모 D1/);
    assert.match(comments,/메모 E1/);
    assert.match(xml(data,"xl/comments2.xml"),/보존할 메모/);
    const vml=xml(data,"xl/drawings/vmlDrawing1.vml");
    assert.doesNotMatch(vml,/<x:Column>3</);
    assert.match(vml,/<x:Column>4</);
  }
  for (const data of [first,second]) {
    assert.doesNotMatch(xml(data,rels),/example.org\/D1/);
    assert.match(xml(data,rels),/example.org\/E1/);
    assert.match(xml(data,sheet),/<hyperlink ref="E1"/);
  }
  const last=clearAnnotation(first,"편집",rectangle("E1"),"link");
  assert.doesNotMatch(xml(last,sheet),/<hyperlinks/);
  assert.equal(checkOfficeSave(first,last,"xlsx"),null);
});

test("XLSX-825~830 중복 링크와 부분 선택, 보호 시트 및 일치하지 않는 VML 안전 처리",()=>{
  function change(path,from,to) {
    const parts=unzipSync(source);
    parts[path]=strToU8(strFromU8(parts[path]).replace(from,to));
    return zipSync(parts);
  }
  const area=rectangle("D1");
  const shared=change(sheet,'ref="E1" r:id="rId2"','ref="E1" r:id="rId1"');
  assert.match(xml(clearAnnotation(shared,"편집",area,"link"),rels),/example.org\/D1/);
  const partial=change(sheet,'hyperlink ref="D1"','hyperlink ref="D1:D3"');
  assert.throws(()=>clearAnnotation(partial,"편집",area,"link"),/전체/);
  const protectedSheet=change(sheet,"</sheetData>","</sheetData><sheetProtection sheet=\"1\"/>");
  assert.throws(()=>lineSteps(protectedSheet,"편집","s",area,"row"),/보호/);
  assert.throws(()=>clearAnnotation(protectedSheet,"편집",area,"note"),/보호/);
  const broken=change("xl/drawings/vmlDrawing1.vml","<x:Column>3","<x:Column>7");
  assert.throws(()=>clearAnnotation(broken,"편집",area,"note"),/일치/);
});
