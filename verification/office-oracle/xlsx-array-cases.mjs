import {pathToFileURL} from "node:url";
import {readFile} from "node:fs/promises";
import {importTsModule} from "../import-ts.mjs";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";
import {galleryWorkbook,writeGalleryWorkbook} from "./xlsx-gallery-cases.mjs";

const {mathPlan,arrayFunctions,arrayReadRange,readArrayKinds,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
export const baseline=JSON.parse(await readFile(new URL("./xlsx-array-baseline.json",import.meta.url),"utf8"));
const book=await mathWorkbook();
const plans=new Map();
export const cases=[];
try {
  const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
  const api={readCells:request=>book.readCells(request)};
  const dest=await readDestination(api,{sheetId,cells:{anchor:{row:0,col:6}}});
  for (const sample of baseline.cases) {
    const [,name,args,r,c]=/^INDEX\(([A-Z]+)\((.*)\),(\d+),(\d+)\)$/.exec(sample.formula);
    const key=name+"("+args+")";
    if (!plans.has(key)) {
      const entry=arrayFunctions.find(e=>e.name===name);
      const range=arrayReadRange(entry,args);
      const kinds=range?await readArrayKinds(api,dest,range):undefined;
      plans.set(key,mathPlan(entry,args,"G1",undefined,undefined,dest,kinds).formulas);
    }
    const grid=plans.get(key);
    const gallery=grid[r-1]?.[c-1];
    if (!gallery) throw Error("Missing output for "+sample.formula);
    cases.push({...sample,gallery});
  }
  const count=[...plans.values()].reduce((n,grid)=>n+grid.length*grid[0].length,0);
  if (count!==cases.length||new Set(cases.map(c=>c.formula)).size!==count)
    throw Error("Incomplete array cases");
} finally {book.dispose();}
export const arrayWorkbook=()=>galleryWorkbook(cases);

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await writeGalleryWorkbook(cases,501);
