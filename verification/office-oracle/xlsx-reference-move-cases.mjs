import {createRequire} from "node:module";
const ExcelJS=createRequire(import.meta.url)("exceljs");

export const tabs=[
  {action:"rename",name:"Rates",value:"Kim's Data"},
  {action:"delete",name:"Gone"}
];
export const shifts=[
  ["Grid",842,"A2:XFD2"],
  ["Grid",843,"B1:B1048576"],
  ["Data",845,"8"],
  ["Data",846,"H"]
];

export async function sourceBytes() {
  const wb=new ExcelJS.Workbook();
  wb.views=[{activeTab:0,firstSheet:0}];
  const data=wb.addWorksheet("Data");
  const grid=wb.addWorksheet("Grid");
  wb.addWorksheet("Rates").getCell("A1").value=13;
  wb.addWorksheet("Gone").getCell("A1").value=11;
  data.addRows([[2,7,11],[3,8,12],[4,9,13],[5,10,14]]);
  grid.addRows([[1,2,3],[4,5,6],[7,8,9]]);
  const set=(sheet,cell,formula,result)=>{sheet.getCell(cell).value={formula,result};};
  set(grid,"F1","SUM($A$1:$C$3)",45);
  set(grid,"G1","SUM(A1:C1)",6);
  set(data,"E1","Rates!$A$1+1",14);
  set(data,"E2","Gone!A1+1",12);
  set(data,"E3","SUM(Grid!A1:C3)",45);
  set(data,"H3","XFD1",0);
  set(data,"H5","$A$1",2);
  set(data,"H6","A$1",2);
  set(data,"H7","$A1",2);
  set(data,"H8","A1",2);
  set(data,"I8","$A$1",2);
  set(data,"J8","A$1",2);
  set(data,"K8","$A1",2);
  set(data,"L8","SUM(A1:B3 A2:A4)",7);
  set(data,"M8","A1048576",0);
  return new Uint8Array(await wb.xlsx.writeBuffer());
}

// Address, formula, initial value, value after A1 and A2 change on Data.
export const cases=[
  ["H9","A2",3,30],["I8","B1",7,7],["I9","B2",8,8],
  ["I5","$A$1",2,20],["J9","$A$1",2,20],
  ["I6","B$1",7,7],["K9","A$1",2,20],
  ["I7","$A1",2,20],["L9","$A2",3,30],
  ["E1","'Kim''s Data'!$A$1+1",14,14],["E2","#REF!+1","#REF!","#REF!"],
  ["E3","SUM(Grid!A1:B4)",30,30],
  ["M9","SUM(A2:B4 A3:A5)",9,9],
  ["N9","#REF!","#REF!","#REF!"],["I3","#REF!","#REF!","#REF!"]
];
export const gridCases=[["E1","SUM($A$1:$B$4)",30,30],["F1","SUM(A1:B1)",4,4]];
