import {pathToFileURL} from "node:url";
import {galleryFixture,galleryWorkbook,writeGalleryWorkbook} from "./xlsx-gallery-cases.mjs";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";

export async function inferenceBook() {
  const book=await mathWorkbook();
  const rows=[[1,3,5,1,5],[2,2,5,2,1],[4,5,5,3,2],[7,3,5,4,4],[8,6,5,5,3],[10,9,5,6,2]];
  rows.forEach((row,i)=>row.forEach((v,j)=>book.editCell(0,i+4,j,String(v))));
  return book;
}

export const {baseline,cases}=await galleryFixture("inference","inferenceFunctions");
export const inferenceWorkbook=()=>galleryWorkbook(cases,inferenceBook);

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await writeGalleryWorkbook(cases,581,inferenceBook);
