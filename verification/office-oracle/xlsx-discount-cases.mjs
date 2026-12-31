import {pathToFileURL} from "node:url";
import {galleryFixture,galleryWorkbook,writeGalleryWorkbook} from "./xlsx-gallery-cases.mjs";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";

export async function discountBook() {
  const book=await mathWorkbook();
  // Dates are Excel day serials. Include irregular gaps and a date before the first.
  const rows=[[-1000,44000,44000,44000,0.1],[1100,44365,44125,43999,0.12],
    [250,44730,44301,44365,0.08],[300,45095,44600,44730,0.05],[500,45460,44937,45100,0.02],
    [-100,44000,44000.5,44000,1],[20,44365,44365.8,44000,2],[30,44730,44730.2,44000,3],
    [80,45095,45095.9,44000,4],[0,45460,45460.3,44000,5],
    [1200,200,5,1,6],[1.02,16,32,8,4],[-1000,0,250,300,800],[44000,44100,44400,44700,44900]];
  rows.forEach((row,i)=>row.forEach((v,j)=>book.editCell(0,i+4,j,String(v))));
  return book;
}

export const {baseline,cases}=await galleryFixture("discount","discountFunctions");
export const discountWorkbook=()=>galleryWorkbook(cases,discountBook);

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await writeGalleryWorkbook(cases,621,discountBook);
