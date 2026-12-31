import {pathToFileURL} from "node:url";
import {galleryFixture,galleryWorkbook,writeGalleryWorkbook} from "./xlsx-gallery-cases.mjs";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";

export async function bitwiseBook() {
  const book=await mathWorkbook();
  const rows=[[12,10,2,17,4],[281474976710655,1,47,7777777777,8],
    [281474976710656,0,48,4000000000,10],[-1,3,-1,7777777000,0],
    [3.5,1.5,-53,1000,11],[255,15,54,8,2]];
  rows.forEach((row,i)=>row.forEach((v,j)=>book.editCell(0,i+4,j,String(v))));
  return book;
}

export const {baseline,cases}=await galleryFixture("bitwise","bitwiseFunctions");
export const bitwiseWorkbook=()=>galleryWorkbook(cases,bitwiseBook);

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await writeGalleryWorkbook(cases,671,bitwiseBook);
