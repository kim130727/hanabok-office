import {openWorkbook} from "@betteroffice/xlsx";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";
import {sourceBytes,changes} from "./xlsx-defined-name-cases.mjs";
import {editName} from "../../src/adapters/office/xlsxDefinedNames.js";
import {mkdir,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

export async function nameBook() {
  (await mathWorkbook()).dispose();
  const source=await sourceBytes(),stages=[];
  let first=source;
  for (const change of changes) {
    first=await editName(first,change);
    stages.push(first);
  }
  const reopened=openWorkbook(first);
  try {
    reopened.editCell(0,0,0,"12");
    return {source,stages,first,second:reopened.save()};
  } finally {reopened.dispose();}
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const prefix="node_modules/.cache/hanabok-xlsx-861";
  await mkdir("node_modules/.cache",{recursive:true});
  const {first,second}=await nameBook();
  await writeFile(prefix+".xlsx",first);
  await writeFile(prefix+"-again.xlsx",second);
}
