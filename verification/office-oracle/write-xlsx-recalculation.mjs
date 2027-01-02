import {openWorkbook} from "@betteroffice/xlsx";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";
import {sourceBytes,options,nameEdits} from "./xlsx-recalculation-cases.mjs";
import {calculateWorkbook,calculationPolicy} from "../../src/adapters/office/xlsxCalculation.js";
import {editName} from "../../src/adapters/office/xlsxDefinedNames.js";
import {mkdir,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

export async function calculationBook() {
  (await mathWorkbook()).dispose();
  const source=await sourceBytes();
  const rebuilt=await calculateWorkbook(source,"Inputs",options);
  const renamed=await editName(rebuilt,nameEdits[0]);
  const first=await editName(renamed,nameEdits[1]);
  const book=openWorkbook(first);
  let edited;
  try {
    book.editCell(0,0,0,"20");
    book.editCell(0,1,0,"7");
    edited=book.save();
  } finally {book.dispose();}
  const second=await calculateWorkbook(edited,"Inputs",{...calculationPolicy(edited),scope:"all"});
  return {source,rebuilt,renamed,first,edited,second};
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const prefix="node_modules/.cache/hanabok-xlsx-901";
  await mkdir("node_modules/.cache",{recursive:true});
  const {first,second}=await calculationBook();
  await writeFile(prefix+".xlsx",first);
  await writeFile(prefix+"-again.xlsx",second);
}
