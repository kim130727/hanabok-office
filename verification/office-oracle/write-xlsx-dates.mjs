import {openWorkbook} from "@betteroffice/xlsx";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";
import {samples,sourceBytes} from "./xlsx-date-cases.mjs";
import {prepareXlsxForEditing,normalizeXlsxFormulaCaches} from "../../src/adapters/office/xlsxFormulaCaches.js";
import {dateCommit,calendarText} from "../../src/adapters/office/xlsxDates.js";
import {mkdir,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

export async function dateBook(date1904) {
  (await mathWorkbook()).dispose();
  const source=await sourceBytes(date1904);
  const book=openWorkbook(source);
  let first;
  try {
    samples(date1904).forEach(({input},row)=>{
      if (input) book.editCell(0,row,0,dateCommit(input,date1904)?.input ?? input);
    });
    book.editCell(0,2,1,calendarText(45000.5,!date1904));
    first=normalizeXlsxFormulaCaches(book.save());
  } finally {book.dispose();}
  const reopened=openWorkbook(prepareXlsxForEditing(first));
  try {
    reopened.editCell(0,0,2,"재저장");
    return {source,first,second:normalizeXlsxFormulaCaches(reopened.save())};
  } finally {reopened.dispose();}
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const prefix="node_modules/.cache/hanabok-xlsx-811-";
  await mkdir("node_modules/.cache",{recursive:true});
  for (const base of [1900,1904]) {
    const {first,second}=await dateBook(base===1904);
    await writeFile(prefix+base+".xlsx",first);
    await writeFile(prefix+base+"-again.xlsx",second);
  }
}
