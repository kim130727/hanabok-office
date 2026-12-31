import {pathToFileURL} from "node:url";
import {galleryFixture,galleryWorkbook,writeGalleryWorkbook} from "./xlsx-gallery-cases.mjs";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";

export async function regressionBook() {
  const book=await mathWorkbook();
  const rows=[[1,3,5,1,8],[2,2,5,2,6],[4,5,5,3,4],[7,3,5,4,2],[8,6,5,5,0],[10,9,5,6,-2],
    [0,0,1,1,2],[1,"x",2,"",4],[2,6,"",3,"x"],[3,9,4,4,8],[4,12,5,5,10]];
  rows.forEach((row,i)=>row.forEach((v,j)=>{if (v!=="") book.editCell(0,i+4,j,String(v));}));
  return book;
}

export const {baseline,cases}=await galleryFixture("regression","regressionFunctions");
export const regressionWorkbook=()=>galleryWorkbook(cases,regressionBook);

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await writeGalleryWorkbook(cases,591,regressionBook);
