import {pathToFileURL} from "node:url";
import {readFile} from "node:fs/promises";
import {importTsModule} from "../import-ts.mjs";
import {galleryWorkbook,writeGalleryWorkbook} from "./xlsx-gallery-cases.mjs";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";

export async function forecastBook() {
  const book=await mathWorkbook();
  const rows=[[1,3,2,1,2],[2,2,4,3,4],[3,5,8,4,6],[4,3,16,6,8],[5,6,32,7,10],[6,9,64,8,12]];
  for (let i=1;i<=24;i++) rows.push([i,5+2*i,10+i+[1,6,0,-2][(i-1)%4],i+1,30]);
  rows.push([1,2,3,4,5],[2,3,5,9,15],[6,7,8,9,10]);
  rows.forEach((row,i)=>row.forEach((v,j)=>book.editCell(0,i+4,j,String(v))));
  return book;
}

const {forecastFunctions,mathPlan}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
export const baseline=JSON.parse(await readFile(new URL("./xlsx-forecast-baseline.json",import.meta.url),"utf8"));
export const cases=baseline.cases.map(sample=>{
  const match=/^INDEX\((.+),(\d+),(\d+)\)$/.exec(sample.formula);
  const source=match?.[1]??sample.formula;
  const entry=forecastFunctions.find(e=>source.startsWith(e.name+"("));
  const plan=mathPlan(entry,source.slice(source.indexOf("(")+1,-1),"G1");
  const gallery=match?plan.formulas[Number(match[2])-1][Number(match[3])-1]:plan.formula;
  return {...sample,gallery};
});
export const forecastWorkbook=()=>galleryWorkbook(cases,forecastBook);

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await writeGalleryWorkbook(cases,601,forecastBook);
