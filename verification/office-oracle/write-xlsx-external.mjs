import {mathWorkbook} from "./xlsx-integer-cases.mjs";
import {externalFixture,formulas} from "./xlsx-external-cases.mjs";
import {assertExternalPreserved,readExternalIndex} from "../../src/adapters/office/xlsxExternalFunctions.js";
import {openWorkbook} from "@betteroffice/xlsx";
import {writeFile,mkdir} from "node:fs/promises";
import ExcelJS from "exceljs";

// This file is only for offline Excel formula-bar checks. Keep every call
// unreachable even if Excel recalculates on open.
const fixture=new ExcelJS.Workbook();
await fixture.xlsx.load(await externalFixture());
const source=fixture.getWorksheet("표본");
const expected=formulas.map((formula,i)=>{
  const wrapped="IF(FALSE,"+formula+",0)";
  source.getCell("A"+(i+1)).value={formula:wrapped,result:0};
  return "="+wrapped.replaceAll("_xlfn.","");
});
source.getCell("B1").value=null;
const bytes=new Uint8Array(await fixture.xlsx.writeBuffer());
(await mathWorkbook()).dispose();
const book=openWorkbook(bytes);
try {
  book.editCell(0,1,3,"42");
  const saved=assertExternalPreserved(readExternalIndex(bytes),book.save());
  await mkdir("node_modules/.cache",{recursive:true});
  const prefix="node_modules/.cache/hanabok-xlsx-771";
  await writeFile(prefix+".xlsx",saved);
  await writeFile(prefix+".json",JSON.stringify(expected));
} finally {book.dispose();}
