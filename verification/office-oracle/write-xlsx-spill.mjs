import {mkdir,writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";
import {sourceBytes} from "./xlsx-spill-cases.mjs";
import {editSpill} from "../../src/adapters/office/xlsxSpill.js";
import {prepareXlsxForEditing,normalizeXlsxFormulaCaches} from "../../src/adapters/office/xlsxFormulaCaches.js";

export async function change(bytes,input,row=0,col=1) {
  const edited=await editSpill(prepareXlsxForEditing(bytes),"Data",{point:{row,col},input});
  return normalizeXlsxFormulaCaches(edited);
}

export async function exercise() {
  (await mathWorkbook()).dispose();
  const source=await sourceBytes();
  const small=await change(source,"=SEQUENCE(2,1,10,2)");
  const large=await change(small,"=SEQUENCE(4,1,10,2)");
  const deleted=await change(large,"");
  const created=await change(deleted,"=SEQUENCE(3,1,5,1)");
  return {source,small,large,deleted,created};
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const books=await exercise();
  await mkdir("node_modules/.cache",{recursive:true});
  for(const name of ["small","large","deleted","created"])
    await writeFile("node_modules/.cache/hanabok-xlsx-921-"+name+".xlsx",books[name]);
}
