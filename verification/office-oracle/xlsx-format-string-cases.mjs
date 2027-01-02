import {createRequire} from "node:module";
export {styles,xml} from "./xlsx-cell-style-cases.mjs";
const ExcelJS=createRequire(import.meta.url)("exceljs");
export const samples=[
  ["A1",42,"0\\%"],
  ["A2",12,'0" kg & <box>"'],
  ["A3",7,"0*-"],
  ["A4",42,"0_)"],
  ["A5",42,"000000"],
  ["A6",12.34,"0.###"],
  ["A7",12.3,"0.???"],
  ["A8",1250000,"0.00,,"],
  ["A9",0.0123,'0.00%"%"'],
  ["A10","ABC",'0"u;v";(0);"-";"ID: "@'],
  ["B8",18000,'0," K"'],
  ["B9",0.015,"0.0%\\%"],
  ["C9",-42,'0"u;v";(0);"-";"ID: "@']
];
export async function sourceBytes() {
  const book=new ExcelJS.Workbook();
  const sheet=book.addWorksheet("Data");
  for (const column of ["A","B","C"]) sheet.getColumn(column).width=30;
  for (const [address,value] of samples) sheet.getCell(address).value=value;
  sheet.getCell("B1").value=10;
  sheet.getCell("B2").value={formula:"B1*2",result:20};
  sheet.getCell("A1").font={name:"Arial",bold:true};
  sheet.getCell("A1").alignment={horizontal:"right"};
  const archive=book.addWorksheet("Archive").getCell("A1");
  archive.value=42;
  archive.numFmt='0.00" kg"';
  return new Uint8Array(await book.xlsx.writeBuffer());
}
