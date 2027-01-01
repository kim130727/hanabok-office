import {openWorkbook} from "@betteroffice/xlsx";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";
import {sourceBytes,multiline,localized} from "./xlsx-formula-editor-cases.mjs";
import {changeSeparator} from "../../src/adapters/office/xlsxFormulaEditor.js";
import {prepareXlsxForEditing,normalizeXlsxFormulaCaches} from "../../src/adapters/office/xlsxFormulaCaches.js";
import {mkdir,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

export async function exercise() {
  (await mathWorkbook()).dispose();
  const source=await sourceBytes();
  const book=openWorkbook(prepareXlsxForEditing(source));
  let first;
  try {
    book.editCell(0,0,1,multiline);
    book.editCell(0,0,5,changeSeparator(localized,";",","));
    first=normalizeXlsxFormulaCaches(book.save());
  } finally {book.dispose();}
  const reopened=openWorkbook(prepareXlsxForEditing(first));
  try {
    reopened.editCell(1,1,1,"19");
    reopened.recalculate();
    return {source,first,second:normalizeXlsxFormulaCaches(reopened.save())};
  } finally {reopened.dispose();}
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const prefix="node_modules/.cache/hanabok-xlsx-931";
  await mkdir("node_modules/.cache",{recursive:true});
  const {first,second}=await exercise();
  await writeFile(prefix+".xlsx",first);
  await writeFile(prefix+"-again.xlsx",second);
}
