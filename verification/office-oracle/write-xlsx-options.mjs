import {openWorkbook} from "@betteroffice/xlsx";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";
import {cases,sourceBytes} from "./xlsx-option-cases.mjs";
import {prepareXlsxForEditing,normalizeXlsxFormulaCaches} from "../../src/adapters/office/xlsxFormulaCaches.js";
import {optionCommit} from "../../src/adapters/office/xlsxFormulaOptions.js";
import {mkdir,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

export async function optionBook() {
  (await mathWorkbook()).dispose();
  const source=await sourceBytes();
  const book=openWorkbook(source);
  let first;
  try {
    for (const {row,col,formula} of cases) {
      const input="="+formula;
      book.editCell(0,row,col,optionCommit(input).input??input);
    }
    first=normalizeXlsxFormulaCaches(book.save());
  } finally {book.dispose();}
  const reopened=openWorkbook(prepareXlsxForEditing(first));
  try {
    reopened.editCell(0,34,0,"재열기");
    const second=normalizeXlsxFormulaCaches(reopened.save());
    return {source,first,second};
  } finally {reopened.dispose();}
}

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const {first,second}=await optionBook();
  await mkdir("node_modules/.cache",{recursive:true});
  const prefix="node_modules/.cache/hanabok-xlsx-791";
  await writeFile(prefix+".xlsx",first);
  await writeFile(prefix+"-again.xlsx",second);
  await writeFile(prefix+".json",JSON.stringify(cases));
}
