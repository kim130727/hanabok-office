import {pathToFileURL} from "node:url";
import {galleryFixture,galleryWorkbook,writeGalleryWorkbook} from "./xlsx-gallery-cases.mjs";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";

export async function repaymentBook() {
  const book=await mathWorkbook();
  const rows=[[0.01,1,12,1200,0],[0.02,2,24,2400,1],[-0.01,12,36,5000,0],[0,6,60,10000,1]];
  rows.forEach((row,i)=>row.forEach((v,j)=>book.editCell(0,i+4,j,String(v))));
  return book;
}

export const {baseline,cases}=await galleryFixture("repayment","repaymentFunctions");
export const repaymentWorkbook=()=>galleryWorkbook(cases,repaymentBook);

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await writeGalleryWorkbook(cases,611,repaymentBook);
