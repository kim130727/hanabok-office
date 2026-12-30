import {pathToFileURL} from "node:url";
import {galleryWorkbook,writeGalleryWorkbook} from "./xlsx-gallery-cases.mjs";

import {readFile} from "node:fs/promises";
import {importTsModule} from "../import-ts.mjs";

const {mathPlan,legacyFunctions}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
export const baseline=JSON.parse(await readFile(new URL("./xlsx-legacy-baseline.json",import.meta.url),"utf8"));
export const cases=baseline.cases.map((sample,i)=>{
  const {formula,r=0,c=0,sourceText}=sample;
  const name=sample.args?"REGEXEXTRACT":formula.split("(")[0];
  const entry=legacyFunctions.find(e=>e.name===name);
  const args=sample.args??formula.slice(name.length+1,-1);
  const plan=mathPlan(entry,args,"G"+(i+1),undefined,sourceText);
  return {...sample,gallery:plan.formulas[r][c]};
});
export const legacyWorkbook=()=>galleryWorkbook(cases);

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await writeGalleryWorkbook(cases,471);
