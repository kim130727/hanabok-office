import {openWorkbook} from "@betteroffice/xlsx";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";
import {samples,sourceBytes} from "./xlsx-cell-input-cases.mjs";
import {prepareXlsxForEditing,normalizeXlsxFormulaCaches} from "../../src/adapters/office/xlsxFormulaCaches.js";
import {parseCellInput} from "../../src/adapters/office/xlsxCellInput.js";
import {mkdir,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

export async function inputBook() {
  (await mathWorkbook()).dispose();
  const source = await sourceBytes();
  const book = openWorkbook(source);
  let first;
  try {
    samples.forEach(([input,,,options], row) => {
      book.editCell(0,row,0,parseCellInput(input, options).input ?? input);
    });
    first = normalizeXlsxFormulaCaches(book.save());
  } finally {book.dispose();}
  const reopened = openWorkbook(prepareXlsxForEditing(first));
  try {
    reopened.editCell(0,0,2,"재저장");
    return {source, first, second:normalizeXlsxFormulaCaches(reopened.save())};
  } finally {reopened.dispose();}
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {first,second} = await inputBook();
  const prefix = "node_modules/.cache/hanabok-xlsx-801";
  await mkdir("node_modules/.cache",{recursive:true});
  await writeFile(prefix+".xlsx",first);
  await writeFile(prefix+"-again.xlsx",second);
  await writeFile(prefix+".json",JSON.stringify(samples.map(([input,kind,value],i) => ({
    address:"A"+(i+1),kind,value,formula:input.startsWith("=") ? input : null
  }))));
}
