import {openWorkbook} from "@betteroffice/xlsx";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";
import {sourceBytes,tabs,shifts} from "./xlsx-reference-move-cases.mjs";
import {prepareXlsxForEditing,normalizeXlsxFormulaCaches} from "../../src/adapters/office/xlsxFormulaCaches.js";
import {editStructure} from "../../src/adapters/office/xlsxShiftCells.js";
import {editTab} from "../../src/adapters/office/xlsxSheetTabs.js";
import {mkdir,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

export async function movedBook() {
  (await mathWorkbook()).dispose();
  const source=await sourceBytes();
  let bytes=prepareXlsxForEditing(source);
  const stages=[];
  for (const tab of tabs) {
    bytes=await editTab(bytes,tab);
    stages.push(bytes);
  }
  for (const [name,id,range] of shifts) {
    bytes=await editStructure(bytes,name,{command:"xlsx."+id,range});
    stages.push(bytes);
  }
  const first=normalizeXlsxFormulaCaches(bytes);
  const book=openWorkbook(prepareXlsxForEditing(first));
  try {
    book.editCell(0,0,0,"20");
    book.editCell(0,1,0,"30");
    return {source,stages,first,second:normalizeXlsxFormulaCaches(book.save())};
  } finally {book.dispose();}
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const prefix="node_modules/.cache/hanabok-xlsx-881";
  await mkdir("node_modules/.cache",{recursive:true});
  const {first,second}=await movedBook();
  await writeFile(prefix+".xlsx",first);
  await writeFile(prefix+"-again.xlsx",second);
}
