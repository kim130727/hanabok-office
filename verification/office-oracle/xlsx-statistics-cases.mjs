import {pathToFileURL} from "node:url";
import {galleryFixture,galleryWorkbook,writeGalleryWorkbook} from "./xlsx-gallery-cases.mjs";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";

export async function statisticsBook() {
  const book=await mathWorkbook();
  [1,1,1,1,2,2,4,8,16,64].forEach((n,i)=>book.editCell(0,i+4,0,String(n)));
  book.editCell(0,4,2,'="5"');
  book.editCell(0,5,2,"=FALSE()");
  book.editCell(0,4,3,"=SQRT(-1)");
  return book;
}

export const {baseline,cases}=await galleryFixture("statistics","statisticsFunctions");
export const statisticsWorkbook=()=>galleryWorkbook(cases,statisticsBook);

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await writeGalleryWorkbook(cases,531,statisticsBook);
