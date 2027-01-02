import {openWorkbook} from "@betteroffice/xlsx";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";
import {sourceBytes,cases} from "./xlsx-auto-fill-cases.mjs";
import {autoFill} from "../../src/adapters/office/xlsxAutoFill.js";
import {mkdir,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

export async function exercise() {
  (await mathWorkbook()).dispose();
  const source=await sourceBytes();
  let first=source;
  for (const [mode,range,end,options] of cases)
    first=await autoFill(first,"Data",{mode,source:range,end,...options});
  const book=openWorkbook(first);
  try {
    book.editCell(0,1,1,"21");
    return {source,first,second:book.save()};
  } finally {book.dispose();}
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const prefix="node_modules/.cache/hanabok-xlsx-1001";
  await mkdir("node_modules/.cache",{recursive:true});
  const {first,second}=await exercise();
  await writeFile(prefix+".xlsx",first);
  await writeFile(prefix+"-again.xlsx",second);
}
