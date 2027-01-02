import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {unzipSync,zipSync,strFromU8,strToU8} from "fflate";
import {openWorkbook} from "@betteroffice/xlsx";
import {dateBook} from "../../verification/office-oracle/write-xlsx-dates.mjs";
import {samples} from "../../verification/office-oracle/xlsx-date-cases.mjs";
import {checkOfficeSave} from "../../src/adapters/office/officeSaveGuard.js";
import {uses1904,setDateSystem,dateCommit,calendarText,negativeDisplay,elapsedDays} from "../../src/adapters/office/xlsxDates.js";

const baseline=JSON.parse(readFileSync(new URL("../../verification/office-oracle/xlsx-dates-baseline.json",import.meta.url),"utf8"));
for (const base of [1900,1904]) {
  const system=base===1904;
  const {source,first,second}=await dateBook(system);
  test("XLSX-811~820 "+base+"년 기준 한국어 Excel 일련번호와 표시값, 재저장",()=>{
    const cases=baseline[base].cases;
    assert.equal(cases.length,31);
    const formats=samples(system);
    for (const bytes of [first,second]) {
      assert.equal(checkOfficeSave(source,bytes,"xlsx"),null);
      assert.equal(uses1904(bytes),system);
      const wb=openWorkbook(bytes);
      try {
        const sheetId=wb.readCells({ranges:[]}).sheets[0].sheetId;
        const read=wb.readCells({ranges:[{sheetId,range:{kind:"a1",a1:"A1:B30"}}]});
        assert.ok(read.ok);
        const grid=read.ranges[0].cells;
        assert.equal(grid[0][1].value.kind,"text");
        assert.equal(grid[1][1].value.value,45000.5);
        const diffs=[];
        for (const {address,value,display} of cases) {
          const row=Number(address.slice(1))-1;
          const cell=grid[row][address[0]==="A"?0:1];
          const actual=cell.value.value;
          const preview=negativeDisplay(actual,formats[row].format,system);
          const shown=preview??cell.displayText;
          if (typeof actual!=="number" || Math.abs(actual-value)>1e-9 || display!==shown)
            diffs.push([address,value,actual,display,shown]);
        }
        assert.deepEqual(diffs,[]);
      } finally {wb.dispose();}
    }
  });

  test("XLSX-811·812 "+base+" 통합 문서 전환은 숫자·서식·다른 파트를 유지",()=>{
    assert.equal(setDateSystem(first,system),first);
    const changed=setDateSystem(first,!system);
    assert.equal(uses1904(changed),!system);
    const before=unzipSync(first),after=unzipSync(changed);
    assert.deepEqual(Object.keys(before).sort(),Object.keys(after).sort());
    for (const name of Object.keys(before)) if(name!=="xl/workbook.xml") assert.deepEqual(before[name],after[name]);
    const wb=openWorkbook(changed);
    try {
      const sheetId=wb.readCells({ranges:[]}).sheets[0].sheetId;
      const cell=wb.readCells({ranges:[{sheetId,range:{kind:"a1",a1:"A10"}}]}).ranges[0].cells[0][0];
      assert.equal(cell.value.value,45000.5);
      assert.equal(cell.displayText,baseline[system?1900:1904].cases[9].display);
      assert.equal(uses1904(wb.save()),!system);
    } finally {wb.dispose();}
  });
}

test("XLSX-811·812 누락된 속성, 접두사와 주석, 기존 workbookPr 보존",()=>{
  const path="xl/workbook.xml";
  for (const pr of ["","<x:workbookPr filterPrivacy='1' date1904='false'/>"]) {
    const xml='<x:workbook xmlns:x="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><!-- <workbookPr date1904="1"/> --><x:fileVersion/>'+pr+'<x:sheets/></x:workbook>';
    const bytes=zipSync({[path]:strToU8(xml)});
    assert.equal(uses1904(bytes),false);
    const edited=setDateSystem(bytes,true);
    assert.equal(uses1904(edited),true);
    const out=strFromU8(unzipSync(edited)[path]);
    assert.ok(out.includes('<x:fileVersion/><x:workbookPr'));
    if (pr) assert.ok(out.includes("filterPrivacy='1'"));
    assert.equal(uses1904(setDateSystem(edited,false)),false);
  }
});

test("XLSX-813·814·819·820 날짜 체계 간 복사와 윤일 및 시간대 경계",()=>{
  for (const [n,text] of [[59,"1900-02-28"],[60,"1900-02-29"],[60.5,"1900-02-29 12:00:00"],[61,"1900-03-01"],[1462,"1904-01-01"],[2958465+86399/86400,"9999-12-31 23:59:59"]])
    assert.equal(calendarText(n,false),text);
  for (const n of [0,1,59,365.5,44197+45296/86400,2957003]) assert.equal(calendarText(n,true),calendarText(n+1462,false));
  for (const n of [-1,NaN,Infinity,2957004,123.123456]) assert.equal(calendarText(n,true),null);
  assert.equal(dateCommit("2024-03-10T02:30:00").input,"2024-03-10 02:30:00");
  assert.equal(dateCommit("1900-02-29T12:00",true),null);
  for (const v of ["2025-02-29T12:00","2025-01-01T25:00","2024-03-10T02:30:00Z","2024-03-10T02:30:00+09:00","'2025-01-01","=TODAY()"]) assert.equal(dateCommit(v),null);
});

test("XLSX-815~818 음수·누적 시간과 잘못된 입력",()=>{
  assert.equal(elapsedDays("24:00"),1);
  assert.equal(elapsedDays("-06:00"),-0.25);
  assert.equal(elapsedDays("49:02:03"),(49*3600+123)/86400);
  for (const v of ["12:30","-0:60","25:00:60","'-06:00","1:2","25:30abc"]) assert.equal(elapsedDays(v),null);
  assert.equal(negativeDisplay(-0.25,"[h]:mm:ss",false),null);
  assert.equal(negativeDisplay(-0.25,"[h]:mm:ss",true),"-6:00:00");
  assert.equal(negativeDisplay(-1,"yyyy-mm-dd",true),"-1904-01-02");
});
