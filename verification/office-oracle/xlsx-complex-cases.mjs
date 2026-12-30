import {pathToFileURL} from "node:url";
import {galleryFixture,galleryWorkbook,writeGalleryWorkbook} from "./xlsx-gallery-cases.mjs";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";

export async function complexBook() {
  const book=await mathWorkbook();
  const rows=[["3+4i","1-2i","3+4j","i","j"],["-2+i","2-i","2-j",3,4],
    ["-i","j","0",-1,0],["2","-3","-i","-j",1],
    [" 1 + 2i","=\"\"","3+ 4j","1 2"," i "],["4-i","2+j","2+3j","0.2","-1.5"]];
  rows.forEach((row,i)=>row.forEach((v,j)=>book.editCell(0,i+4,j,String(v))));
  return book;
}

export const {baseline,cases}=await galleryFixture("complex","complexFunctions");
export const complexWorkbook=()=>galleryWorkbook(cases,complexBook);

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await writeGalleryWorkbook(cases,681,complexBook);
