import {test} from "node:test";
import assert from "node:assert/strict";
import ExcelJS from "exceljs";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {mathWorkbook} from "../../verification/office-oracle/xlsx-integer-cases.mjs";
import {calendarWorkbook,cases} from "../../verification/office-oracle/xlsx-calendar-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {calendarFunctions,mathPlan,insertMath,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>calendarFunctions.find(item=>item.name===name);
const formula=(name,args)=>mathPlan(entry(name),args,"G1").formula;

test("XLSX-481~490 달력 인수, 주말 생략, 범위 제한과 순환 참조",()=>{
  assert.equal(calendarFunctions.length,10);
  calendarFunctions.forEach((e,i)=>{
    assert.equal(e.id,"xlsx."+(481+i));
    assert.ok(formula(e.name,e.example).includes(e.name+"("));
  });
  assert.equal(formula("NETWORKDAYS.INTL","a1,b1,, $c$2:c4"),"NETWORKDAYS.INTL(A1,B1,1,$C$2:C4)");
  assert.equal(formula("EDATE",'"2024-01-31",1'),'EDATE(DATEVALUE("2024-01-31"),1)');
  for (const [name,args] of [
    ["DATEVALUE","A1,A2"],["TIMEVALUE","A1:A2"],["DAYS360","1"],["WORKDAY.INTL",'A1,2,"1111111"'],
    ["WORKDAY.INTL","A1,1,,A2:A4098"],["WORKDAY.INTL","A1,2,A1:B2"],["NETWORKDAYS.INTL","1,2,1,A1:H1"],
    ["NETWORKDAYS.INTL","1,2,,Sheet2!A1"],["NETWORKDAYS.INTL","1,2,,"],["ISOWEEKNUM","G1"],
    ["EDATE",'DATE(2024,1,1),1'],["EOMONTH",'A1,1,2'],["WEEKNUM","1,22"],["WEEKNUM","1,3"],
    ["YEARFRAC","A1,B1,0,0"],["YEARFRAC","A1,B1:B2"],["DATEVALUE",'"2024-02-29"&A2']
  ]) assert.throws(()=>formula(name,args),name+" "+args);
});

test("XLSX-481~490 한국어 Excel 실측 363건, 오류·연말·윤년 및 WASM 재열기",async()=>{
  const {bytes,before,after}=await calendarWorkbook();
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const name of ["WORKDAY.INTL","NETWORKDAYS.INTL","ISOWEEKNUM"])
    assert.ok(xml.includes("_xlfn."+name+"("));
  assert.equal(cases.length,363);
  for (const [i,c] of cases.entries()) for (const row of [before[i],after[i]]) {
    assert.equal(row.original,c.formula);
    assert.equal(row.formula,c.gallery);
    if (typeof c.excel==="number")
      assert.ok(typeof row.result==="number"&&Math.abs(row.result-c.excel)<=1e-12*Math.abs(c.excel),c.formula);
    else assert.equal(row.result,c.excel,c.formula);
  }
});

test("XLSX-481~490 참조 날짜, 휴일과 기준 변경 후 재계산",async()=>{
  const book=await mathWorkbook();
  try {
    const {sheets}=book.readCells({ranges:[]});
    const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"G1:M1"}};
    const update=(row,value)=>book.editCell(0,row,4,value);
    ["2024년 2월 29일","12:00","45293","45351","45382","0","44197"].forEach((v,i)=>update(i,v));
    const formulas=[formula("DATEVALUE","E1"),formula("TIMEVALUE","E2"),formula("WORKDAY.INTL","45292,5,,E3:E3"),
      formula("NETWORKDAYS.INTL","45292,45298,1,E3:E3"),formula("YEARFRAC","E4,E5,E6"),
      formula("ISOWEEKNUM","E7"),formula("WEEKNUM","E7,21")];
    const {version}=book.readCells({ranges:[]});
    assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas:[formulas]}]}).ok);
    const read=()=>book.readCells({ranges:[target]}).ranges[0].cells[0].map(c=>c.value.value);
    // Direct clock input becomes a number. TIMEVALUE requires text.
    assert.equal(read()[1],"#VALUE!");
    update(1,"'12:00");
    assert.deepEqual(read(),[45351,0.5,45300,4,31/360,53,53]);
    update(0,"'2024-03-01");
    update(1,"'06:00");
    update(2,"45297");
    update(5,"3");
    update(6,"44200");
    assert.deepEqual(read(),[45352,0.25,45299,5,31/365,1,1]);
  } finally {book.dispose();}
});

test("XLSX-481~482 숫자 결과와 날짜·시간 표시 형식 보존",async()=>{
  const init=await mathWorkbook();
  init.dispose();
  const file=new ExcelJS.Workbook(),sheet=file.addWorksheet("날짜");
  sheet.getCell("A1").numFmt="yyyy-mm-dd";
  sheet.getCell("B1").numFmt="hh:mm";
  const book=openWorkbook(new Uint8Array(await file.xlsx.writeBuffer()));
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    for (const [col,name] of ["DATEVALUE","TIMEVALUE"].entries()) {
      const dest=await readDestination(api,{sheetId,cells:{anchor:{row:0,col}}});
      await insertMath(api,dest,entry(name),entry(name).example,false);
    }
    const saved=book.save(),reopened=openWorkbook(saved);
    try {
      const cells=reopened.readCells({ranges:[{sheetId,range:{kind:"a1",a1:"A1:B1"}}]}).ranges[0].cells[0];
      assert.deepEqual(cells.map(c=>c.value.value),[45351,0.5]);
      assert.deepEqual(cells.map(c=>c.displayText),["2024-02-29","12:00"]);
    } finally {reopened.dispose();}
    const restored=new ExcelJS.Workbook();
    await restored.xlsx.load(saved);
    assert.equal(restored.getWorksheet("날짜").getCell("A1").numFmt,"yyyy-mm-dd");
    assert.equal(restored.getWorksheet("날짜").getCell("B1").numFmt,"hh:mm");
  } finally {book.dispose();}
});
