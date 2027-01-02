import {createRequire} from "node:module";
export {xml} from "./xlsx-cell-style-cases.mjs";
const ExcelJS=createRequire(import.meta.url)("exceljs");
export const cases=[
  ["values","A1","A3"],["formats","B1","B3"],["extend","C1","C3"],
  ["custom","D1","D4",{list:"준비,검토,완료"}],["days","E1","E3"],["months","F1","F3"],
  ["quarters","G1","G3"],["growth","H1","H3",{rate:10}],["workdays","I1","I3"],
  ["interpolate","J1","J5"],["extend","K1:K2","K4"]
];
export async function sourceBytes() {
  const book=new ExcelJS.Workbook();
  const sheet=book.addWorksheet("Data");
  for(const [key,value] of Object.entries({
    B1:8,B2:11,B3:15,D1:"검토",E1:"토요일",F1:"12월",G1:4,H1:100,I1:45296.5,J1:10,J5:30,K1:2,K2:5
  })) sheet.getCell(key).value=value;
  sheet.getCell("A1").value={formula:"B1*2",result:16};
  sheet.getCell("A1").numFmt="0.00%";
  sheet.getCell("A2").numFmt="0.00";
  sheet.getCell("B1").font={bold:true,name:"Arial"};
  sheet.getCell("B1").numFmt='0.0" kg"';
  sheet.getCell("B3").value={formula:"B2+4",result:15};
  sheet.getCell("C1").value={formula:"B1+$B$1",result:16};
  sheet.getCell("C2").font={italic:true,name:"Arial"};
  sheet.getCell("C2").numFmt="0.000";
  sheet.getCell("I1").numFmt="yyyy-mm-dd hh:mm";
  sheet.getCell("L1").value={formula:"SUM(H1:H3)",result:100};
  book.addWorksheet("Archive").getCell("A1").value="Archive";
  return new Uint8Array(await book.xlsx.writeBuffer());
}
