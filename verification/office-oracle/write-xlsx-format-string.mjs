import {openWorkbook} from "@betteroffice/xlsx";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";
import {sourceBytes,samples} from "./xlsx-format-string-cases.mjs";
import {editStyle} from "../../src/adapters/office/xlsxCellStyle.js";
import {mkdir,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

export async function exercise() {
  (await mathWorkbook()).dispose();
  const source=await sourceBytes();
  let first=source;
  for (const [range,,code] of samples)
    first=editStyle(first,"Data",range,{numberFormat:{kind:"custom",code}});
  first=editStyle(first,"Data","B2",{numberFormat:{kind:"custom",code:"000000"}});
  const book=openWorkbook(first);
  try {
    book.editCell(0,0,1,"15");
    return {source,first,second:book.save()};
  } finally {book.dispose();}
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const prefix="node_modules/.cache/hanabok-xlsx-981";
  await mkdir("node_modules/.cache",{recursive:true});
  const {first,second}=await exercise();
  await writeFile(prefix+".xlsx",first);
  await writeFile(prefix+"-again.xlsx",second);
}
