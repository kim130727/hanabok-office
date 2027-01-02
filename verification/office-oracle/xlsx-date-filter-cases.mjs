import {createRequire} from "node:module";
export {xml} from "./xlsx-cell-style-cases.mjs";
const ExcelJS=createRequire(import.meta.url)("exceljs");
export const base={range:"B1:D8",key:"C"};
const now=new Date(),y=now.getFullYear(),m=now.getMonth(),d=now.getDate();
const day=(month,date)=>Date.UTC(y,month,date);
const q=Math.floor(m/3)*3,sun=d-now.getDay();
const periods=[
  ["Today","today",day(m,d),day(m,d+1)],
  ["Yesterday","yesterday",day(m,d-1),day(m,d)],
  ["Week","thisWeek",day(m,sun),day(m,sun+7)],
  ["PreviousMonth","lastMonth",day(m-1,1),day(m,1)],
  ["Quarter","thisQuarter",day(q,1),day(q+3,1)],
  ["CurrentYear","thisYear",day(0,1),day(12,1)]
];
const group={mode:"dateGroup",groups:["2024","2025-02","2026-03-10"]};
export const cases=[
  ...periods.map(([name,mode])=>[name,{mode},[3,4,5]]),
  ["Groups",group,[2,3,5,7]],
  ["Again",{mode:"reapply"},[2,3,5]],
  ["Independent",{mode:"clearColumn",key:"B"},[2,3,5,7]],
  ["Visible",{mode:"copy"},[2,3,5,7]]
];
export async function sourceBytes(epoch=false) {
  const book=new ExcelJS.Workbook();
  book.properties.date1904=epoch;
  for (const [i,[name]] of cases.entries()) {
    const sheet=book.addWorksheet(name);
    sheet.getColumn(3).width=23;
    sheet.addRow([null,"Item","Date","Note"]);
    const [,,start,end]=periods[i]??[];
    const dates=start?[start-60000,start,start+3600000,end-60000,end,end+86400000,null]:
      ["2024-02-29","2024-12-31","2025-01-31","2025-02-01","2026-03-09","2026-03-10","2026-03-11"];
    dates.forEach((value,index)=>{
      const row=sheet.addRow([null,index+1,value===null?null:new Date(value),"Row "+(index+2)]);
      row.getCell(3).numFmt="yyyy-mm-dd hh:mm";
    });
  }
  book.addWorksheet("Archive").getCell("A1").value="Keep";
  return new Uint8Array(await book.xlsx.writeBuffer());
}
