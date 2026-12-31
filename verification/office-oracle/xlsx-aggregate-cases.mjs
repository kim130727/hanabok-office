import {pathToFileURL} from "node:url";
import {galleryFixture,galleryWorkbook,writeGalleryWorkbook} from "./xlsx-gallery-cases.mjs";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";

export async function aggregateBook() {
  const book=await mathWorkbook();
  // Repeated extremes, tied modes in encounter order, a constant column,
  // mixed cells and two equally sized data sets in different orders.
  const rows=[
    [4,1,7,1,6],[2,2,7,2,5],[4,3,7,null,4],
    [2,4,7,"x",3],[1,5,7,5,2],[1,6,7,6,1],
    [-3,7,7,-3,0],[8,8,7,8,-1],
  ];
  rows.forEach((row,i)=>row.forEach((v,j)=>{
    if(v!=null)book.editCell(0,i+4,j,String(v));
  }));
  return book;
}

export const {baseline,cases}=await galleryFixture("aggregate","aggregateFunctions");
export const equivalents={
  STDEV:"STDEV.S",
  STDEVP:"STDEV.P",
  VAR:"VAR.S",
  VARP:"VAR.P",
  RANK:"RANK.EQ",
  PERCENTILE:"PERCENTILE.INC",
  PERCENTRANK:"PERCENTRANK.INC",
  QUARTILE:"QUARTILE.INC",
  MODE:"MODE.SNGL",
  FORECAST:"FORECAST.LINEAR",
};

// F and G contain the original and gallery formulas. Recalculate the modern
// equivalents independently in H so comparing two legacy spellings cannot pass.
async function comparisonBook() {
  const book=await aggregateBook();
  const {sheets,version}=book.readCells({ranges:[]});
  const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"H1:H"+cases.length}};
  const formulas=cases.map(({formula})=>[formula.replace(/^[A-Z]+/,name=>equivalents[name])]);
  const result=book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas}]});
  if (!result.ok) {
    book.dispose();
    throw Error(JSON.stringify(result.failure));
  }
  return book;
}
export const aggregateWorkbook=()=>galleryWorkbook(cases,comparisonBook);

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await writeGalleryWorkbook(cases,731,comparisonBook);
