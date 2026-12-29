import {openWorkbook} from "@betteroffice/xlsx";
import {readFile,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {normalizeXlsxFormulaCaches} from "../../src/adapters/office/xlsxFormulaCaches.js";
import {importTsModule} from "../import-ts.mjs";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";

const {roundingFunctions,mathFormula}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
export const baseline=JSON.parse(await readFile(new URL("./xlsx-rounding-baseline.json",import.meta.url),"utf8"));
export const cases=baseline.cases.map(({formula,excel},i)=>{
  const entry=roundingFunctions.find(e=>formula.startsWith(e.name+"("));
  const args=formula.slice(formula.indexOf("(")+1,-1);
  return {formula,excel,gallery:mathFormula(entry,args,"G"+(i+1))};
});

export async function roundingWorkbook() {
  const book=await mathWorkbook();
  try {
    const {sheets,version}=book.readCells({ranges:[]});
    const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"F1:G"+cases.length}};
    const result=book.applyEdits({expectVersion:version,steps:[{
      op:"setFormulas",target,formulas:cases.map(c=>[c.formula,c.gallery]),
    }]});
    if (!result.ok) throw Error(JSON.stringify(result.failure));
    const read=b=>b.readCells({ranges:[target]}).ranges[0].cells.map(([native,gallery])=>({
      original:native.formula,formula:gallery.formula,result:gallery.value.value,
    }));
    const before=read(book);
    const bytes=normalizeXlsxFormulaCaches(book.save());
    const reopened=openWorkbook(bytes);
    try {return {bytes,before,after:read(reopened)};}
    finally {reopened.dispose();}
  } finally {book.dispose();}
}

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const {bytes,after}=await roundingWorkbook();
  const prefix="node_modules/.cache/hanabok-xlsx-411";
  await writeFile(prefix+".xlsx",bytes);
  await writeFile(prefix+".json",JSON.stringify(after));
}
