import {createRequire} from "node:module";
const ExcelJS=createRequire(import.meta.url)("exceljs");
export const dateFormat="yyyy-mm-dd hh:mm:ss";
export const elapsedFormat="[h]:mm:ss";

export function samples(date1904) {
  const last=date1904 ? 2957003 : 2958465;
  return [
    ...[-1,0,1,58,59,60,60.5,61,1462,45000.5,45000.75,last,last+86399/86400]
      .map(value=>({value,format:dateFormat})),
    ...[-0.25,0,0.25,1,1.5,3.125].map(value=>({value,format:elapsedFormat})),
    ...["1904-01-01","2000-02-29","2025-01-02T12:34:56","2024-03-10 02:30:00","2024-11-03 01:30:00",
      "9999-12-31 23:59:59",date1904?"1904-02-29":"1900-02-29"].map(input=>({input,format:dateFormat})),
    ...["25:30","-06:00","49:02:03","-30:15:00"].map(input=>({input,format:elapsedFormat})),
  ];
}

export async function sourceBytes(date1904=false) {
  const wb=new ExcelJS.Workbook();
  wb.properties.date1904=date1904;
  const sheet=wb.addWorksheet("날짜");
  sheet.getColumn(1).width=32;
  sheet.getColumn(2).width=30;
  samples(date1904).forEach(({value,format},i)=>{
    const cell=sheet.getCell(i+1,1);
    if (value!==undefined) cell.value=value;
    cell.numFmt=format;
  });
  sheet.getCell("B1").value="2025-01-02";
  sheet.getCell("B2").value=45000.5;
  // Avoid the locale-dependent built-in short date for the paste target.
  sheet.getCell("B3").numFmt="yyyy-mm-dd hh:mm";
  return new Uint8Array(await wb.xlsx.writeBuffer());
}
