import {openWorkbook} from "@betteroffice/xlsx";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";
import {sourceBytes} from "./xlsx-sheet-tab-cases.mjs";
import {groupSteps,editTab,saveGroup} from "../../src/adapters/office/xlsxSheetTabs.js";
import {mkdir,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

export async function tabBook() {
  (await mathWorkbook()).dispose();
  const source=await sourceBytes();
  const book=openWorkbook(source);
  let grouped;
  try {
    const sheets=book.readCells({ranges:[]}).sheets;
    const steps=groupSteps(sheets,["North","South"],"B2","8");
    const result=book.applyEdits({expectVersion:book.version(),steps});
    if (!result.ok) throw Error(JSON.stringify(result));
    grouped=book.save();
  } finally {book.dispose();}
  const renamed=await editTab(grouped,{action:"rename",name:"South",value:"East"});
  const first=await editTab(renamed,{action:"duplicate",name:"North"});
  const reopened=openWorkbook(first);
  try {
    reopened.editCell(0,1,1,"14");
    return {source,grouped,renamed,first,second:reopened.save()};
  } finally {reopened.dispose();}
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const prefix="node_modules/.cache/hanabok-xlsx-851";
  await mkdir("node_modules/.cache",{recursive:true});
  const {grouped,first,second}=await tabBook();
  await writeFile(prefix+"-group.xlsx",saveGroup(grouped,["North","South"]));
  await writeFile(prefix+".xlsx",first);
  await writeFile(prefix+"-again.xlsx",second);
}
