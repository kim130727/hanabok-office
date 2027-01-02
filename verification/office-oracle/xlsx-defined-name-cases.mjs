import {createRequire} from "node:module";
import {strToU8,strFromU8,zipSync,unzipSync} from "fflate";
const ExcelJS=createRequire(import.meta.url)("exceljs");

export async function sourceBytes() {
  const wb=new ExcelJS.Workbook();
  wb.views=[{activeTab:0,firstSheet:0}];
  for (const [i,name] of ["Sales","East","Summary"].entries()) {
    const sheet=wb.addWorksheet(name);
    sheet.getCell("A1").value=(i+1)*10;
    sheet.getCell("B1").value={formula:"UnitPrice*2",result:i===0?20:60};
    sheet.getCell("C1").value={formula:"SUM(Units)",result:13};
    sheet.getCell("D1").value={formula:"OldFee+1",result:8};
    sheet.getCell("E1").value={formula:"BonusValue+1",result:{error:"#NAME?"}};
    sheet.getCell("F1").value={formula:"HiddenFee*2",result:14};
  }
  wb.worksheets[0].getCell("A2").value=3;
  wb.worksheets[0].getCell("A3").value=2;
  const parts=unzipSync(new Uint8Array(await wb.xlsx.writeBuffer()));
  const key="xl/workbook.xml";
  const definitions='<definedNames>'+
    '<definedName name="UnitPrice" comment="Global price">Summary!$A$1</definedName>'+
    '<definedName name="UnitPrice" localSheetId="0" comment="Sales price">Sales!$A$1</definedName>'+
    '<definedName name="Units" comment="Volume &amp; count">Sales!$A$1:$A$2</definedName>'+
    '<definedName name="OldFee">7</definedName>'+
    '<definedName name="HiddenFee" hidden="1" comment="Do not change">7</definedName>'+
    '</definedNames>';
  parts[key]=strToU8(strFromU8(parts[key]).replace("<calcPr",definitions+"<calcPr"));
  return zipSync(parts);
}

export const changes=[
  {action:"create",name:"UnitPrice",scope:1,refersTo:"=East!$A$1"},
  {action:"update",name:"Units",scope:null,refersTo:"Sales!$A$1:$A$3"},
  {action:"create",name:"BonusValue",scope:null,refersTo:"=SUM(Sales!$A$1,East!$A$1)"},
  {action:"delete",name:"OldFee",scope:null}
];
