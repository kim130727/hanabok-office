import {openWorkbook} from "@betteroffice/xlsx";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";
import {editMerge} from "../../src/adapters/office/xlsxMerge.js";
import {sourceBytes,center,distributed} from "./xlsx-alignment-cases.mjs";
import {editStyle} from "../../src/adapters/office/xlsxCellStyle.js";
import {mkdir,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

export async function exercise() {
  (await mathWorkbook()).dispose();
  const source=await sourceBytes();
  let result=source;
  for (const [range,options] of [["A1:C1",center],["A2",{horizontal:"justify"}],["B2",distributed],
    ["C2",{shrinkToFit:true}],["D2",{vertical:"distributed"}],["E2",{readingOrder:2}]])
    result=editStyle(result,"Data",range,options);
  const single=await editMerge(result,"Data","G5:H6",{action:"merge"});
  const copied=await editMerge(single,"Data","G5:H6",{action:"copy",destination:"K5"});
  const expanded=await editMerge(copied,"Data","G5:H6",{action:"row",destination:"6"});
  const first=await editMerge(expanded,"Data","G5:H7",{action:"column",destination:"H"});
  const book=openWorkbook(first);
  try {
    book.editCell(0,2,0,"15");
    return {source,single,copied,first,second:book.save()};
  } finally {book.dispose();}
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const prefix="node_modules/.cache/hanabok-xlsx-961";
  await mkdir("node_modules/.cache",{recursive:true});
  const {first,second}=await exercise();
  await writeFile(prefix+".xlsx",first);
  await writeFile(prefix+"-again.xlsx",second);
}
