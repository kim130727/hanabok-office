import {openWorkbook} from "@betteroffice/xlsx";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";
import {sourceBytes,sequence} from "./xlsx-shift-cases.mjs";
import {editStructure} from "../../src/adapters/office/xlsxShiftCells.js";
import {mkdir,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

export async function shiftBook() {
  (await mathWorkbook()).dispose();
  const source=await sourceBytes(),stages=[];
  let first=source;
  for (const request of sequence) {
    first=await editStructure(first,"Data",request);
    stages.push(first);
  }
  const reopened=openWorkbook(first);
  try {
    reopened.editCell(0,0,0,"111");
    return {source,stages,first,second:reopened.save()};
  } finally {reopened.dispose();}
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const prefix="node_modules/.cache/hanabok-xlsx-841";
  await mkdir("node_modules/.cache",{recursive:true});
  const {first,second}=await shiftBook();
  await writeFile(prefix+".xlsx",first);
  await writeFile(prefix+"-again.xlsx",second);
}
