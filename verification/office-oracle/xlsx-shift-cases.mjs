import {createRequire} from "node:module";
const ExcelJS=createRequire(import.meta.url)("exceljs");

export async function sourceBytes() {
  const wb=new ExcelJS.Workbook();
  const sheet=wb.addWorksheet("Data");
  for (let r=1;r<=5;r++) sheet.getRow(r).values=[1,2,3,4].map(c=>10*r+c);
  sheet.getCell("F1").value={formula:"C2+$A$1",result:34};
  sheet.getCell("G1").value={formula:"SUM(A1:A5)",result:155};
  sheet.getCell("B2").numFmt="0.00";
  sheet.getRow(2).height=24;
  sheet.getColumn(2).width=16;
  sheet.getRow(4).hidden=true;
  sheet.getColumn(4).hidden=true;
  wb.addWorksheet("Check").getCell("A1").value={formula:"Data!C2",result:23};
  return new Uint8Array(await wb.xlsx.writeBuffer());
}

export const changes=[
  ["B2"],["C2"],["B2"],["C2"],["2"],["B"],["3","4"],["C","D"],["4:5"],["D:E"]
].map(([range,destination],i)=>({command:"xlsx."+(841+i),range,destination}));
// Undo the horizontal shift before exercising the vertical pair.
export const sequence=[0,2,1,3,4,5,6,7,8,9].map(i=>changes[i]);
