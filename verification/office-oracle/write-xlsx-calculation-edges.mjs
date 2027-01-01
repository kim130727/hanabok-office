import {openWorkbook} from "@betteroffice/xlsx";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";
import {sourceBytes,cases,changes} from "./xlsx-calculation-edges-cases.mjs";
import {formulaCommit} from "../../src/adapters/office/xlsxFormulaOptions.js";
import {prepareXlsxForEditing,normalizeXlsxFormulaCaches} from "../../src/adapters/office/xlsxFormulaCaches.js";
import {mkdir,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";

export async function edgeBook() {
  (await mathWorkbook()).dispose();
  const source=await sourceBytes();
  function save(bytes,update) {
    const book=openWorkbook(prepareXlsxForEditing(bytes));
    try {
      if (update) for (const [row,input] of changes) book.editCell(0,row-1,0,input);
      else for (const [i,[expression]] of cases.entries()) {
        const input="="+expression;
        const decision=formulaCommit(input);
        if (decision.action==="refuse") throw Error(decision.message);
        book.editCell(0,i,1,decision.input??input);
      }
      book.recalculate();
      return normalizeXlsxFormulaCaches(book.save());
    } finally {book.dispose();}
  }
  const first=save(source,false);
  return {source,first,second:save(first,true)};
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const prefix="node_modules/.cache/hanabok-xlsx-891";
  await mkdir("node_modules/.cache",{recursive:true});
  const {first,second}=await edgeBook();
  await writeFile(prefix+".xlsx",first);
  await writeFile(prefix+"-again.xlsx",second);
}
