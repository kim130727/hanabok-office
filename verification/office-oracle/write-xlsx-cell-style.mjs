import {openWorkbook} from "@betteroffice/xlsx";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";
import {sourceBytes,main,alternate} from "./xlsx-cell-style-cases.mjs";
import {editStyle} from "../../src/adapters/office/xlsxCellStyle.js";
import {mkdir,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

export async function exercise() {
  (await mathWorkbook()).dispose();
  const source=await sourceBytes();
  const merged=editStyle(source,"Data","A1",main);
  const first=editStyle(merged,"Data","B1",alternate);
  const book=openWorkbook(first);
  try {
    book.editCell(0,1,0,"15");
    return {source,merged,first,second:book.save()};
  } finally {book.dispose();}
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const prefix="node_modules/.cache/hanabok-xlsx-941";
  await mkdir("node_modules/.cache",{recursive:true});
  const {first,second}=await exercise();
  await writeFile(prefix+".xlsx",first);
  await writeFile(prefix+"-again.xlsx",second);
}
