import {pathToFileURL} from "node:url";
import {galleryFixture,galleryWorkbook,writeGalleryWorkbook} from "./xlsx-gallery-cases.mjs";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";

export async function engineeringBook() {
  const book=await mathWorkbook();
  const rows=[[1,"m","cm","FF",4],[32,"F","C",1010,8],[-1,"kg","g","FFFFFFFFFF",2],
    [2.5,"MiB","byte","1FF",10],[511,"km","m","G",0],[-512,"m","s","1111111111",11]];
  rows.forEach((row,i)=>row.forEach((v,j)=>book.editCell(0,i+4,j,String(v))));
  return book;
}

export const {baseline,cases}=await galleryFixture("engineering","engineeringFunctions");
export const engineeringWorkbook=()=>galleryWorkbook(cases,engineeringBook);

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await writeGalleryWorkbook(cases,661,engineeringBook);
