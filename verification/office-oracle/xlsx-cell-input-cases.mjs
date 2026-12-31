import {createRequire} from "node:module";
const ExcelJS = createRequire(import.meta.url)("exceljs");

export const comma = {decimal:",",group:"."};
export const space = {decimal:",",group:" "};

// input, expected type and value, optional input separators
export const samples = [
  ["00123","text","00123"],
  ["123456789012345678","text","123456789012345678"],
  ["1.25e+3","number",1250],
  ["-9007199254740993","text","-9007199254740993"],
  ["12,75","number",12.75,comma],
  ["1.234,56","number",1234.56,comma],
  ["TRUE","bool",true],
  ["'=1+1","text","=1+1"],
  ['=""',"text",""],
  ["''원문","text","'원문"],
  ["'TRUE","text","TRUE"],
  ["'","text",""],
  ["","empty",null],
  ["=1+1","number",2],
  ["123456789012345","number",123456789012345],
  ["1234567890123456","text","1234567890123456"],
  ["'123","text","123"],
  ["+0012","text","+0012"],
  ["-7,5e-2","number",-0.075,comma],
  ["1 234 567,89","number",1234567.89,space],
  ["1,234,567.25","number",1234567.25],
  ["12,34.56","text","12,34.56"],
  ["1.2.3","text","1.2.3",comma],
  ["false","bool",false],
  ["'FALSE","text","FALSE"],
  ["'  앞뒤  ","text","  앞뒤  "],
  ["1E400","text","1E400"],
  ["'1E3","text","1E3"],
  ["0.125","number",0.125],
  ["000","text","000"],
  ["1,000","text","1,000",{decimal:".",group:""}],
  ["1.234.567.890.123.456","text","1.234.567.890.123.456",comma],
  ["'000123","text","000123"],
  ["1.234","number",1234,comma],
  ["1,234","number",1.234,comma],
  ["1,234","number",1234],
  ["'@SUM(A1)","text","@SUM(A1)"],
  ["1\u202f000,5","number",1000.5,space],
];

export async function sourceBytes() {
  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet("입력");
  sheet.getColumn(1).width = 30;
  sheet.getCell("A13").value = "지우기";
  sheet.getCell("B1").value = "00019";
  sheet.getCell("B2").value = "=1+1";
  sheet.getCell("B3").value = "TRUE";
  sheet.getCell("B4").value = 123;
  sheet.getCell("B4").numFmt = "00000";
  return new Uint8Array(await book.xlsx.writeBuffer());
}
