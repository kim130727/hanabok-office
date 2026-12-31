import {pathToFileURL} from "node:url";
import {galleryFixture,galleryWorkbook,writeGalleryWorkbook} from "./xlsx-gallery-cases.mjs";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";

export async function discreteBook() {
  const book=await mathWorkbook();
  const rows=[[0,0.1,0.5,0,0.25],[1,0.2,0.4,1,0.25],[2,0.3,0.1,1,0.25],[3,0.4,0,2,0.25],
    [1,0.5,0.2,0.5,0.5],[2,0.5,0.2,-0.1,0.499],[3,0,0.3,0.6,0.001],[4,0,0.3,0,0]];
  rows.forEach((row,i)=>row.forEach((v,j)=>book.editCell(0,i+4,j,String(v))));
  return book;
}

export const {baseline,cases}=await galleryFixture("discrete","discreteFunctions");
export const discreteWorkbook=()=>galleryWorkbook(cases,discreteBook);

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await writeGalleryWorkbook(cases,571,discreteBook);
