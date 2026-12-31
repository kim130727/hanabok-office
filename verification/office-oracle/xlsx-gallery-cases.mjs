import {openWorkbook} from "@betteroffice/xlsx";
import {readFile,writeFile} from "node:fs/promises";
import {normalizeXlsxFormulaCaches} from "../../src/adapters/office/xlsxFormulaCaches.js";
import {importTsModule} from "../import-ts.mjs";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";

export async function galleryFixture(group,exportName) {
  const sdk=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
  const baseline=JSON.parse(await readFile(new URL(`./xlsx-${group}-baseline.json`,import.meta.url),"utf8"));
  const cases=baseline.cases.map((sample,i)=>{
    const {formula}=sample;
    const entry=sdk[exportName].find(e=>formula.startsWith(e.name+"("));
    const args=formula.slice(formula.indexOf("(")+1,-1);
    return {...sample,gallery:sdk.mathFormula(entry,args,"G"+(i+1))};
  });
  return {baseline,cases};
}

export async function galleryWorkbook(cases,makeBook=mathWorkbook) {
  const book=await makeBook();
  try {
    const {sheets,version}=book.readCells({ranges:[]});
    const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"F1:G"+cases.length}};
    // Leave headroom under the engine's 1 Mi UTF-16 code unit edit limit.
    let nextVersion=version;
    for (let start=0;start<cases.length;) {
      const formulas=[];
      let size=0;
      for (let i=start;i<cases.length;i++) {
        const {formula,gallery}=cases[i];
        size+=formula.length+gallery.length;
        if (size>1_000_000&&formulas.length) break;
        formulas.push([formula,gallery]);
      }
      const end=start+formulas.length;
      const batch={...target,range:{kind:"a1",a1:"F"+(start+1)+":G"+end}};
      const result=book.applyEdits({expectVersion:nextVersion,steps:[{op:"setFormulas",target:batch,formulas}]});
      if (!result.ok) throw Error(JSON.stringify(result.failure));
      start=end;
      if (start<cases.length) nextVersion=book.readCells({ranges:[]}).version;
    }
    const read=b=>b.readCells({ranges:[target]}).ranges[0].cells.map(([native,gallery])=>({
      original:native.formula,formula:gallery.formula,result:gallery.value.value,
    }));
    const before=read(book);
    const bytes=normalizeXlsxFormulaCaches(book.save());
    const reopened=openWorkbook(bytes);
    try {return {bytes,before,after:read(reopened)};}
    finally {reopened.dispose();}
  } finally {book.dispose();}
}

export async function writeGalleryWorkbook(cases,id,makeBook) {
  const {bytes,after}=await galleryWorkbook(cases,makeBook);
  const prefix="node_modules/.cache/hanabok-xlsx-"+id;
  await writeFile(prefix+".xlsx",bytes);
  await writeFile(prefix+".json",JSON.stringify(after));
}
