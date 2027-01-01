import {openWorkbook} from "@betteroffice/xlsx";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";
import {sourceBytes,changes} from "./xlsx-dimension-cases.mjs";
import {prepareXlsxForEditing,normalizeXlsxFormulaCaches} from "../../src/adapters/office/xlsxFormulaCaches.js";
import {changeDimensions} from "../../src/adapters/office/xlsxDimensions.js";
import {mkdir,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

export async function dimensionBook() {
  (await mathWorkbook()).dispose();
  const source=await sourceBytes();
  let bytes=source;
  for (const change of changes) {
    const book=openWorkbook(bytes);
    try {bytes=changeDimensions(book.save(),"크기",change);}
    finally {book.dispose();}
  }
  const first=normalizeXlsxFormulaCaches(bytes);
  const reopened=openWorkbook(prepareXlsxForEditing(first));
  try {
    reopened.editCell(0,0,0,"11");
    return {source,first,second:normalizeXlsxFormulaCaches(reopened.save())};
  } finally {reopened.dispose();}
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const prefix="node_modules/.cache/hanabok-xlsx-831";
  await mkdir("node_modules/.cache",{recursive:true});
  const {first,second}=await dimensionBook();
  await writeFile(prefix+".xlsx",first);
  await writeFile(prefix+"-again.xlsx",second);
}
