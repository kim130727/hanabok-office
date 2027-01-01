import {createRequire} from "node:module";
const ExcelJS=createRequire(import.meta.url)("exceljs");
export async function sourceBytes() {
  const wb=new ExcelJS.Workbook();
  const sheet=wb.addWorksheet("크기");
  for (let i=1;i<=7;i++) {
    sheet.getRow(i).values=[i,10*i,20*i,30*i,40*i,50*i];
    sheet.getColumn(i).width=14;
  }
  for (let i=2;i<=5;i++) {
    sheet.getRow(i).height=24;
    sheet.getRow(i).hidden=true;
    sheet.getColumn(i).hidden=true;
    sheet.getColumn(i).numFmt="0.00";
  }
  sheet.getCell("G1").value={formula:"SUM(A1:A7)",result:28};
  sheet.getCell("G6").value="참조 유지";
  const other=wb.addWorksheet("보존");
  other.getRow(3).height=21;
  other.getCell("A3").value=411;
  return new Uint8Array(await wb.xlsx.writeBuffer());
}

export const changes=[
  {axis:"row",mode:"show",range:"3:4"},
  {axis:"column",mode:"show",range:"C:D"},
  {axis:"row",mode:"size",range:"3:4",value:30},
  {axis:"column",mode:"size",range:"C:D",value:20},
  {axis:"row",mode:"size",range:"6",value:36},
  {axis:"column",mode:"size",range:"F",value:21},
  {axis:"row",mode:"standard",value:18},
  {axis:"column",mode:"standard",value:15}
];
