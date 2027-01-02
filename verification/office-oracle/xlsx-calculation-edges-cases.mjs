import {createRequire} from "node:module";
const ExcelJS=createRequire(import.meta.url)("exceljs");

// B1:B25. Values before and after replacing the inputs in column A.
export const cases=[
  ["A1+5",5,8],
  ["A2+1","#VALUE!",5],
  ["A3*2",24,"#VALUE!"],
  ["A4+2",3,2],
  ["12/A5","#DIV/0!",3],
  ["IF(A5=0,MissingRate,8)","#NAME?",8],
  ["IF(A5=0,#REF!,7)","#REF!",7],
  ["10^A8","#NUM!",100],
  ["IF(A5=0,SUMPRODUCT(D1:D3,E1:E2),SUMPRODUCT(D1:D3,E1:E3))","#VALUE!",32],
  ["IF(A5=0,17,B5)",17,3],
  ["IFERROR(B5,99)",99,3],
  ["B5+1","#DIV/0!",4],
  ["A13^A14","#NUM!",8],
  ["POWER(A13,-1)","#DIV/0!",0.5],
  ["IFERROR(0^0,13)",13,13],
  ["IF(FALSE,0^0,42)",42,42],
  ['"1,200"+3',1203,1203],
  ["ISBLANK(A1)",true,false],
  ["IFERROR(B2,99)",99,5],
  ["10^308",1e308,1e308],
  ["SUMPRODUCT(D1:D3,E1:E2)","#VALUE!","#VALUE!"],
  ["SUM(A3:A4)",0,0],
  ["B13+1","#NUM!",9],
  ["ISERROR(B13)",true,false],
  ["0^A14","#NUM!",0]
];

export const changes=[[1,"3"],[2,"4"],[3,"bad"],[4,"FALSE"],[5,"4"],[8,"2"],[13,"2"],[14,"3"]];

export async function sourceBytes() {
  const wb=new ExcelJS.Workbook();
  const sheet=wb.addWorksheet("Edges");
  sheet.getColumn(2).width=24;
  sheet.getCell("A2").value={formula:'""',result:""};
  sheet.getCell("A3").value="12";
  sheet.getCell("A4").value=true;
  sheet.getCell("A5").value=0;
  sheet.getCell("A8").value=309;
  sheet.getCell("A13").value=0;
  sheet.getCell("A14").value=0;
  for (let row=1;row<=3;row++) {
    sheet.getCell("D"+row).value=row;
    sheet.getCell("E"+row).value=row+3;
  }
  return new Uint8Array(await wb.xlsx.writeBuffer());
}
