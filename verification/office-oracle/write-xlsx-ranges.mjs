import {openWorkbook} from "@betteroffice/xlsx";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";
import {sourceBytes} from "./xlsx-range-cases.mjs";
import {prepareXlsxForEditing,normalizeXlsxFormulaCaches} from "../../src/adapters/office/xlsxFormulaCaches.js";
import {editSteps,rectangle} from "../../src/adapters/office/xlsxRangeEdit.js";
import {lineSteps,clearAnnotation} from "../../src/adapters/office/xlsxRangeParts.js";
import {mkdir,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

export async function rangeBook() {
  (await mathWorkbook()).dispose();
  const source=await sourceBytes();
  const book=openWorkbook(source);
  let data;
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    for (const [op,address,text] of [["fill","A2","첫줄\n다음"],["fill","B2:C3","12"],["row","D4"],["column","F5"],["format","D1"]]) {
      const target=rectangle(address);
      const steps=op==="row" || op==="column" ? lineSteps(book.save(),"편집",sheetId,target,op)
        : editSteps(sheetId,target,op,text);
      const result=book.applyEdits({expectVersion:book.version(),steps});
      if (!result.ok) throw Error(result.failure.code);
    }
    data=book.save();
  } finally {book.dispose();}
  for (const op of ["note","link"]) data=clearAnnotation(data,"편집",rectangle("D1"),op);
  const first=normalizeXlsxFormulaCaches(data);
  const reopened=openWorkbook(prepareXlsxForEditing(first));
  try {
    reopened.editCell(0,0,7,"검증");
    return {source,first,second:normalizeXlsxFormulaCaches(reopened.save())};
  } finally {reopened.dispose();}
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const prefix="node_modules/.cache/hanabok-xlsx-821";
  await mkdir("node_modules/.cache",{recursive:true});
  const {first,second}=await rangeBook();
  await writeFile(prefix+".xlsx",first);
  await writeFile(prefix+"-again.xlsx",second);
}
