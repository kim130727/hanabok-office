import {createRequire} from "node:module";
const ExcelJS=createRequire(import.meta.url)("exceljs");

// A1=2 on first save, 5 after reopening. B1:B3 contain 7,8,9.
export const cases=[
  ["-A1^2",4,25,"=-",2],
  ["+A1",2,5,"=+",2],
  ["2^3^2",64,64,"=2^^3",3],
  ["A1*25%",0.5,1.25,"=%25",1],
  ["SUM($A$1:A3)",9,12,"=SUM(A1:)",8],
  ["SUM(A1:B2 A1:A3)",5,8,"=SUM(A1:B2 A1:)",14],
  ["SUM((A1:A2,A2:A3))",12,15,"=SUM((A1,))",9],
  ['"A""B"&A1','A"B2','A"B5','="open',1],
  ["'O''Brien Data'!A1+A1",13,16,"='Bad!A1",1],
  ["SUM({1,2;3,4})+A1",12,15,"=SUM({1,2;3})",11],
  ["SUM(A1:A3 B1:B3)","#NULL!","#NULL!"],
  ["SUM(A1:B3 B2:B3)",17,17],
  ["2^(3^2)",512,512]
];

export async function sourceBytes() {
  const wb=new ExcelJS.Workbook();
  wb.views=[{activeTab:0,firstSheet:0}];
  const sheet=wb.addWorksheet("Sheet1");
  sheet.addRows([[2,7],[3,8],[4,9]]);
  sheet.getColumn(4).width=24;
  wb.addWorksheet("O'Brien Data").getCell("A1").value=11;
  return new Uint8Array(await wb.xlsx.writeBuffer());
}
