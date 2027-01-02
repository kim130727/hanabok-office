import {openWorkbook} from "@betteroffice/xlsx";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";
import {sourceBytes,cases,base} from "./xlsx-date-filter-cases.mjs";
import {applyFilter,visibleText} from "../../src/adapters/office/xlsxAdvancedFilter.js";
import {mkdir,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

export async function exercise() {
  (await mathWorkbook()).dispose();
  const source=await sourceBytes();
  let first=source;
  for (const [i,[name,options]] of cases.entries()) {
    if (i>=7) first=await applyFilter(first,name,{...base,...cases[6][1]});
    if (i===7) first=await applyFilter(first,name,{...base,mode:"and",key:"B",
      first:{op:"greaterThanOrEqual",value:"1"},second:{op:"lessThan",value:"5"}});
    if (i===8) first=await applyFilter(first,name,{...base,mode:"top",key:"B",amount:3});
    if (i===9) continue;
    first=await applyFilter(first,name,{...base,...options});
  }
  const copied=visibleText(first,"Visible",{...base,mode:"copy"});
  const book=openWorkbook(first);
  try {
    book.editCell(0,1,3,"Changed");
    return {source,first,copied,second:book.save()};
  } finally {book.dispose();}
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const prefix="node_modules/.cache/hanabok-xlsx-1031";
  await mkdir("node_modules/.cache",{recursive:true});
  const {first,second}=await exercise();
  await writeFile(prefix+".xlsx",first);
  await writeFile(prefix+"-again.xlsx",second);
}
