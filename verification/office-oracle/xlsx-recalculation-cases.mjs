import {createRequire} from "node:module";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
const ExcelJS=createRequire(import.meta.url)("exceljs");

export const options={mode:"autoNoTable",iterate:true,count:100,delta:0.000001,scope:"rebuild"};
export const nameEdits=[
  {action:"update",name:"UnitPrice",scope:null,refersTo:"Inputs!$A$2"},
  {action:"delete",name:"OldFee",scope:null}
];

export async function sourceBytes(cycle=true) {
  const wb=new ExcelJS.Workbook();
  wb.views=[{activeTab:0,firstSheet:0}];
  const inputs=wb.addWorksheet("Inputs");
  const summary=wb.addWorksheet("Summary");
  inputs.getCell("A1").value=10;
  inputs.getCell("A2").value=5;
  const set=(sheet,address,formula,result=999)=>{sheet.getCell(address).value={formula,result};};
  for (const [i,f] of ["A1*2","B1+1","B1*3","C1+D1","UnitPrice*2","OldFee+1",cycle?"(H1+A1)/2":"A1","H1+1"].entries())
    set(inputs,"BCDEFGHI"[i]+"1",f);
  for (let n=1;n<=128;n++) set(inputs,"J"+n,(n===1?"A1":"J"+(n-1))+"+1");
  for (const [i,f] of ["Inputs!E1+Inputs!J128","Inputs!F1+1","IFERROR(Inputs!G1,0)","Inputs!I1*2"].entries())
    set(summary,"ABCD"[i]+"1",f,777);
  const parts=unzipSync(new Uint8Array(await wb.xlsx.writeBuffer()));
  const path="xl/workbook.xml";
  parts[path]=strToU8(strFromU8(parts[path]).replace(/<calcPr[^>]*\/>/,
    '<definedNames><definedName name="UnitPrice">Inputs!$A$1</definedName><definedName name="OldFee">7</definedName></definedNames>'+
    '<calcPr calcId="191029" calcMode="auto" calcOnSave="1" fullCalcOnLoad="0"/>'));
  return zipSync(parts);
}

export function expected(value,price) {
  return [[value*2,value*2+1,value*6,value*8+1,price*2,"#NAME?",value,value+1,value+128],
    [value*9+129,price*2+1,0,2*(value+1)]];
}
