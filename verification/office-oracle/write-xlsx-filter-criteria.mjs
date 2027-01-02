import {openWorkbook} from "@betteroffice/xlsx";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";
import {sourceBytes,cases,base} from "./xlsx-filter-criteria-cases.mjs";
import {applyFilter} from "../../src/adapters/office/xlsxAdvancedFilter.js";
import {mkdir,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

export async function exercise() {
  (await mathWorkbook()).dispose();
  const source=await sourceBytes();
  let first=source;
  for (const [name,options] of cases)
    first=await applyFilter(first,name,{...base,...options});
  const book=openWorkbook(first);
  try {
    book.editCell(0,1,3,"Changed");
    return {source,first,second:book.save()};
  } finally {book.dispose();}
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const prefix="node_modules/.cache/hanabok-xlsx-1021";
  await mkdir("node_modules/.cache",{recursive:true});
  const {first,second}=await exercise();
  await writeFile(prefix+".xlsx",first);
  await writeFile(prefix+"-again.xlsx",second);
}
