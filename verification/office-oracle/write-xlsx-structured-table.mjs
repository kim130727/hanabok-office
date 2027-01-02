import {openWorkbook} from "@betteroffice/xlsx";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";
import {sourceBytes,cases,base} from "./xlsx-structured-table-cases.mjs";
import {editTable,tableIndex,expandTableInputs} from "../../src/adapters/office/xlsxStructuredTable.js";
import {mkdir,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

export async function exercise() {
  (await mathWorkbook()).dispose();
  const source=await sourceBytes();
  const editor=openWorkbook(source);
  let first;
  try {
    editor.editCell(0,5,1,"Kiwi");
    editor.editCell(0,5,2,"40");
    first=await expandTableInputs(source,editor.save(),tableIndex(source));
  } finally {editor.dispose();}
  for (const [i,[name,options]] of cases.entries()) {
    if (i===0) continue;
    first=await editTable(first,name,{...base(i),...options});
    if (i===7) first=await editTable(first,name,{...base(i),range:"B2:D6",index:2,mode:"max"});
  }
  const book=openWorkbook(first);
  try {
    book.editCell(0,3,6,"Changed");
    return {source,first,second:book.save()};
  } finally {book.dispose();}
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const prefix="node_modules/.cache/hanabok-xlsx-1041";
  await mkdir("node_modules/.cache",{recursive:true});
  const {first,second}=await exercise();
  await writeFile(prefix+".xlsx",first);
  await writeFile(prefix+"-again.xlsx",second);
}
