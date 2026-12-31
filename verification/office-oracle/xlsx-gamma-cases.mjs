import {pathToFileURL} from "node:url";
import {galleryFixture,galleryWorkbook,writeGalleryWorkbook} from "./xlsx-gallery-cases.mjs";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";

export async function gammaBook() {
  const book=await mathWorkbook();
  const rows=[[10,12,0,-1,2],[20,18,2,4,3],[30,30,3,5,4],[40,40,4,6,5],[50,45,5,7,6],[60,65,6,8,7]];
  rows.forEach((row,i)=>row.forEach((v,j)=>book.editCell(0,i+4,j,String(v))));
  return book;
}

export const {baseline,cases}=await galleryFixture("gamma","gammaFunctions");
export const gammaWorkbook=()=>galleryWorkbook(cases,gammaBook);

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await writeGalleryWorkbook(cases,561,gammaBook);
