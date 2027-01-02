import {createRequire} from "node:module";
const ExcelJS=createRequire(import.meta.url)("exceljs");

export async function sourceBytes(single=false) {
  const wb=new ExcelJS.Workbook();
  wb.views=[{activeTab:0,firstSheet:0}];
  const names=single?["North","Vault","Archive"]:["North","Vault","South","Archive","West","North (2)"];
  for (const [i,name] of names.entries()) {
    const state=name==="Vault"?"veryHidden":name==="Archive"?"hidden":"visible";
    const sheet=wb.addWorksheet(name,{state,views:[{showGridLines:true}]});
    sheet.getCell("A1").value=(i+1)*10;
    sheet.getCell("B2").value=1;
    sheet.getCell("C2").value={formula:"A1+B2",result:(i+1)*10+1};
    sheet.getCell("C2").numFmt="0.00";
    if (name==="West") sheet.getCell("D2").value={formula:"North!B2+South!B2",result:2};
    if (name==="Vault") sheet.getCell("D2").value="preserve";
  }
  return new Uint8Array(await wb.xlsx.writeBuffer());
}
