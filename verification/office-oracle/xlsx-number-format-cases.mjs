import {createRequire} from "node:module";
export {styles,xml} from "./xlsx-cell-style-cases.mjs";
const ExcelJS=createRequire(import.meta.url)("exceljs");
export const samples=[
  ["A1",-1234.5,{kind:"parentheses"}],
  ["A2",-1234.5,{kind:"red"}],
  ["A3",0,{kind:"hideZero"}],
  ["A4","ABC",{kind:"prefix",prefix:"ID & < "}],
  ["A5",12.3401,{kind:"optional",places:3}],
  ["A6",12345,{kind:"significant",digits:3}],
  ["A7",1.5,{kind:"fraction",denominator:8}],
  ["A8",125,{kind:"condition",threshold:100}],
  ["A9",45292,{kind:"date",locale:"en-US"}],
  ["A10",1.5,{kind:"elapsed"}],
  ["B8",75,{kind:"condition",threshold:100}],
  ["B9",45292,{kind:"date",locale:"ko-KR"}],
  ["C9",45292,{kind:"date",locale:"ja-JP"}]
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
