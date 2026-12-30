import {pathToFileURL} from "node:url";
import {galleryFixture,galleryWorkbook,writeGalleryWorkbook} from "./xlsx-gallery-cases.mjs";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";

export async function couponBook() {
  const book=await mathWorkbook();
  // Excel 1900 date system. Columns A:C contain settlement, maturity and issue.
  const rows=[[45383,45658,45292,0.05,0.04],[45351,45535,45322,98,100],
    [45292,45658,44927,1000,2],[45474,45658,45292,0,1],[45382,45657,44927,4,3]];
  rows.forEach((row,i)=>row.forEach((v,j)=>book.editCell(0,i+4,j,String(v))));
  return book;
}

export const {baseline,cases}=await galleryFixture("coupon","couponFunctions");
export const couponWorkbook=()=>galleryWorkbook(cases,couponBook);

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await writeGalleryWorkbook(cases,641,couponBook);
