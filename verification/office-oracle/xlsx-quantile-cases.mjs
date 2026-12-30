import {pathToFileURL} from "node:url";
import {readFile} from "node:fs/promises";
import {importTsModule} from "../import-ts.mjs";
import {galleryWorkbook,writeGalleryWorkbook} from "./xlsx-gallery-cases.mjs";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";

export async function quantileBook() {
  const book=await mathWorkbook();
  [1,1,1,1,2,2,4,8,16,64].forEach((n,i)=>book.editCell(0,i+4,0,String(n)));
  book.editCell(0,4,2,'="5"');
  book.editCell(0,5,2,"=FALSE()");
  book.editCell(0,4,3,"=SQRT(-1)");
  [9,3,5,5,3,9,1,2].forEach((n,i)=>book.editCell(0,i+4,1,String(n)));
  return book;
}

const {mathPlan,readModeCount,readDestination,quantileFunctions}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
export const baseline=JSON.parse(await readFile(new URL("./xlsx-quantile-baseline.json",import.meta.url),"utf8"));
export const cases=[];
const book=await quantileBook();
try {
  const api={readCells:p=>book.readCells(p)};
  const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
  const dest=await readDestination(api,{sheetId,cells:{anchor:{row:0,col:6}}});
  const modes=new Map();
  for (const sample of baseline.cases) {
    const {formula}=sample;
    const mode=/^INDEX\(MODE\.MULT\((.+)\),(\d+),1\)$/.exec(formula);
    let gallery;
    if (mode) {
      const [,args,index]=mode;
      if (!modes.has(args)) {
        const rows=await readModeCount(api,dest,args);
        const entry=quantileFunctions.find(e=>e.name==="MODE.MULT");
        modes.set(args,mathPlan(entry,args,"G1",undefined,undefined,dest,rows).formulas);
      }
      gallery=modes.get(args)[Number(index)-1]?.[0];
    } else {
      const entry=quantileFunctions.find(e=>formula.startsWith(e.name+"("));
      const args=formula.slice(formula.indexOf("(")+1,-1);
      gallery=mathPlan(entry,args,"G"+(cases.length+1)).formula;
    }
    if (!gallery) throw Error("Missing output for "+formula);
    cases.push({...sample,gallery});
  }
  const count=[...modes.values()].reduce((sum,rows)=>sum+rows.length,0);
  if (count!==cases.filter(c=>c.formula.startsWith("INDEX(")).length) throw Error("Incomplete mode results");
} finally {book.dispose();}

export const quantileWorkbook=()=>galleryWorkbook(cases,quantileBook);
if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await writeGalleryWorkbook(cases,541,quantileBook);
