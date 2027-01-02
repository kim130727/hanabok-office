import {createRequire} from "node:module";
export {xml} from "./xlsx-cell-style-cases.mjs";
const ExcelJS=createRequire(import.meta.url)("exceljs");
export const cases=[
  ["add","A1:A2","D1"],["subtract","A1","E1"],["multiply","A1","F1"],["divide","A1","G1"],
  ["values","B3","D3"],["formulas","B3","D4"],["widths","B1","H1"],
  ["noBorders","B5","D5"],["notes","B6","D6"],["validation","B7","D7"]
];
export async function sourceBytes() {
  const book=new ExcelJS.Workbook();
  const sheet=book.addWorksheet("Data");
  sheet.getColumn("B").width=23;
  sheet.getColumn("H").width=11;
  for(const [key,value] of Object.entries({
    A1:4,A2:3,A3:5,A4:7,C4:10,B1:2,D1:20,D2:6,E1:20,F1:20,G1:20,
    B5:"Copy",D5:"Before",B6:"Origin",D6:"Target",B7:7,D7:8,H1:"Width"
  })) sheet.getCell(key).value=value;
  sheet.getCell("B3").value={formula:"A3+$A3+B$1+$A$1",result:16};
  sheet.getCell("B3").numFmt='0.00" kg"';
  sheet.getCell("D1").numFmt="0.00";
  sheet.getCell("I1").value={formula:"SUM(D1:G1)",result:80};
  for (const cell of ["D3","D4"]) sheet.getCell(cell).font={italic:true,name:"Arial"};
  sheet.getCell("B5").font={bold:true,name:"Arial"};
  sheet.getCell("B5").border={left:{style:"thick"}};
  sheet.getCell("D5").border={bottom:{style:"double"}};
  sheet.getCell("B6").note="Review this";
  sheet.getCell("C6").note="Keep this";
  sheet.getCell("B7").dataValidation={type:"whole",operator:"between",allowBlank:true,formulae:["A7","$A$1+10"]};
  sheet.getCell("F7").dataValidation={type:"list",formulae:['"A,B"']};
  book.addWorksheet("Archive").getCell("A1").value="Archive";
  return new Uint8Array(await book.xlsx.writeBuffer());
}
