import {createRequire} from "node:module";
export {styles,xml} from "./xlsx-cell-style-cases.mjs";
const ExcelJS=createRequire(import.meta.url)("exceljs");
export const center={horizontal:"centerContinuous"};
export const distributed={horizontal:"distributed",vertical:"distributed",readingOrder:2};
export async function sourceBytes() {
  const book=new ExcelJS.Workbook();
  const data=book.addWorksheet("Data");
  data.addRows([["Growth"],["Alpha Beta","Spacing","Long long content","Height","RTL"],[10,20,{formula:"SUM(A3:B3)",result:30}]]);
  data.getCell("G5").value="Title";
  data.getCell("G5").font={name:"Arial",bold:true};
  data.getCell("H8").value=7;
  data.getCell("F3").value={formula:"SUM(H7:H8)",result:7};
  data.getCell("C2").alignment={wrapText:true};
  book.addWorksheet("Archive").getCell("A1").value="Archive";
  return new Uint8Array(await book.xlsx.writeBuffer());
}
