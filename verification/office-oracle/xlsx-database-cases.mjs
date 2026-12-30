import {pathToFileURL} from "node:url";
import {galleryFixture,galleryWorkbook,writeGalleryWorkbook} from "./xlsx-gallery-cases.mjs";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";

export async function databaseBook() {
  const book=await mathWorkbook();
  const rows=[
    ["품목","지역","수량","금액","비고"],
    ["사과","서울",2,100,"A"],["사과","부산",4,200,"B"],["배","서울",5,0],
    ["사과즙","서울",6,-50,"a"],["감","부산",null,300,"B"],["배","대구","미정",400],
    [],[],["지역","수량","수량","품목","비고"],
    ["서울",">=4","<6","사과","A"],["부산",">2","<=6","배","B"],
    ["지역","수량","품목","금액","없는열"],
    ["대구",">10","사*","<>0","사과"],
    ["지역","수량","품목","금액","비고"],
    [null,null,"사?","<0","<>"],
    ["품목","수량","지역","금액","비고"],
    ["=\"=사과\"",4,"<>서울",">=0","="],
  ];
  rows.forEach((row,i)=>row.forEach((v,j)=>{
    if(v!=null)book.editCell(0,i+4,j,String(v));
  }));
  return book;
}

export const {baseline,cases}=await galleryFixture("database","databaseFunctions");
export const databaseWorkbook=()=>galleryWorkbook(cases,databaseBook);

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await writeGalleryWorkbook(cases,711,databaseBook);
