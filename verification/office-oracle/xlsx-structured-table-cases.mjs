import {createRequire} from "node:module";
export {xml} from "./xlsx-cell-style-cases.mjs";
const ExcelJS=createRequire(import.meta.url)("exceljs");
export const cases=[
  ["Rows",{mode:"rows"},"B2:D6",3],
  ["Columns",{mode:"column"},"B2:E5",4],
  ["Headers",{mode:"column",header:"Bonus"},"B2:E5",4],
  ["Rename",{mode:"rename",header:"Points"},"B2:D5",3],
  ["Remove",{mode:"delete"},"B2:C5",2],
  ["Numbers",{mode:"count"},"B2:D6",3,2],
  ["Mean",{mode:"average"},"B2:D6",3,15],
  ["Limits",{mode:"min"},"B2:D6",3,10],
  ["Custom",{mode:"custom",formula:"=SUM(Order9[Score])*2"},"B2:D6",3,60],
  ["NoFilter",{mode:"unfilter"},"B2:D5",3]
];
export const base=i=>({table:"Order"+(i+1),range:"B2:D5",index:1});
export async function sourceBytes() {
  const book=new ExcelJS.Workbook();
  for (const [i,[name]] of cases.entries()) {
    const sheet=book.addWorksheet(name),table=base(i).table;
    for (const col of ["B","C","D","E","G"]) sheet.getColumn(col).width=16;
    sheet.addTable({name:table,ref:"B2",headerRow:true,totalsRow:false,
      columns:["Item","Score","Qty"].map(name=>({name,filterButton:true})),
      rows:[["Apple",10,3],["Pear",20,8],["Grape","N/A",1]],
      style:{theme:"TableStyleMedium4",showRowStripes:true}});
    sheet.getCell("G2").value={formula:"SUM("+table+"[Score])",result:30};
    sheet.getCell("G4").value="Keep";
    if (i===1) sheet.getCell("E2").value="Extra";
  }
  const archive=book.addWorksheet("Archive");
  archive.getCell("B1").value={formula:"SUM(Order4[Score])",result:30};
  archive.getCell("B2").value={formula:"SUM(Order5[Score])",result:30};
  archive.getCell("B3").value={formula:'"Order4[Score]"',result:"Order4[Score]"};
  return new Uint8Array(await book.xlsx.writeBuffer());
}
