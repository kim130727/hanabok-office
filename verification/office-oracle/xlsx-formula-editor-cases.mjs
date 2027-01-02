import {createRequire} from "node:module";
const ExcelJS=createRequire(import.meta.url)("exceljs");

export async function sourceBytes() {
  const wb=new ExcelJS.Workbook();
  const data=wb.addWorksheet("Data");
  data.addRows([[10],[20],[30]]);
  data.getCell("B1").value={formula:"SUM(A1:A2,1)",result:31};
  data.getCell("B2").value={formula:"IF(A1>5,SUM(A1,A2),0)",result:30};
  data.getCell("C1").value={formula:"1/0",result:{error:"#DIV/0!"}};
  data.getCell("D1").value={formula:"C1+1",result:{error:"#DIV/0!"}};
  wb.addWorksheet("Sales 2").addRows([[null,7],[null,9]]);
  return new Uint8Array(await wb.xlsx.writeBuffer());
}

export const multiline="=SUM($A$1:$A$2,\n'Sales 2'!B1:B2)";
export const localized="=SUM(A1;2)";
