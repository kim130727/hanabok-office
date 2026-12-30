import {pathToFileURL} from "node:url";
import {readFile} from "node:fs/promises";
import {importTsModule} from "../import-ts.mjs";
import {galleryWorkbook,writeGalleryWorkbook} from "./xlsx-gallery-cases.mjs";

const {mathPlan,lambdaFunctions}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
export const baseline=JSON.parse(await readFile(new URL("./xlsx-lambda-baseline.json",import.meta.url),"utf8"));
export const cases=[];
for (const {name,input,grid} of baseline.samples) {
  const entry=lambdaFunctions.find(e=>e.name===name);
  const {formula,formulas}=mathPlan(entry,input,"G1");
  const single=grid.length===1&&grid[0].length===1;
  if (grid.length!==formulas.length||grid.some((row,r)=>row.length!==formulas[r].length))
    throw Error("Unexpected dimensions for "+formula);
  grid.forEach((row,r)=>row.forEach((excel,c)=>{
    const original=single?formula:"INDEX("+formula+","+(r+1)+","+(c+1)+")";
    cases.push({name,formula:original,excel,gallery:formulas[r][c],originalExcel:name==="LET"?excel:"#NAME?"});
  }));
}
export const lambdaWorkbook=()=>galleryWorkbook(cases);
if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  await writeGalleryWorkbook(cases,511);
  const {writeFile}=await import("node:fs/promises");
  await writeFile("node_modules/.cache/hanabok-xlsx-511-expected.json",JSON.stringify(cases));
}
