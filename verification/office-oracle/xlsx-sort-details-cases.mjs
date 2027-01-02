import {createRequire} from "node:module";
export {xml} from "./xlsx-cell-style-cases.mjs";
const ExcelJS=createRequire(import.meta.url)("exceljs");
export const base={range:"A1:C6",key:"A",header:true,by:"value"};
export const cases=[
  ["Data",{by:"cellColor",sample:"A3"},[2,4,3,1,5]],
  ["Font",{by:"fontColor",sample:"A5"},[4,5,3,1,2]],
  ["Icon",{by:"icon",sample:"A6"},[5,1,3,2,4]],
  ["Custom",{by:"custom",list:"높음,보통,낮음"},[2,5,3,4,1]],
  ["Across",{horizontal:true,key:"1",range:"A1:F2"},[2,4,3,1,5]],
  ["Case",{caseSensitive:true},[4,2,3,5,1]],
  ["Number",{numericText:true},[5,2,3,4,1]],
  ["Blank",{blanksFirst:true},[2,5,3,4,1]],
  ["Errors",{errorsFirst:true},[2,5,3,4,1]]
];
export async function sourceBytes() {
  const book=new ExcelJS.Workbook();
  const values={
    Custom:["낮음","높음","고정","보통","높음"],Case:["b","a","x","A","B"],Number:["10",2,99,"3",1],
    Blank:[2,null,99,1,null],Errors:[2,{error:"#N/A"},99,1,{error:"#DIV/0!"}]
  };
  for (const [name] of [...cases,["Merged"]]) {
    const sheet=book.addWorksheet(name);
    const keys=values[name]??[3,1,99,2,4];
    if (name==="Across") {
      sheet.addRow(["Key",...keys]);
      sheet.addRow(["ID",1,2,3,4,5]);
      sheet.getColumn(4).hidden=true;
      continue;
    }
    sheet.addRow(["Key","ID","Total",null,1]);
    for (const [i,key] of keys.entries())
      sheet.addRow([key,i+1,{formula:"B"+(i+2)+"*10+$E$1",result:10*(i+1)+1}]);
    sheet.getRow(4).hidden=true;
    if (name==="Data") {
      sheet.autoFilter="A1:C6";
      for(const r of [3,5]) sheet.getCell("A"+r).fill={type:"pattern",pattern:"solid",fgColor:{argb:"FFFF8080"}};
    }
    if (name==="Font") for (const r of [5,6]) sheet.getCell("A"+r).font={name:"Arial",color:{argb:"FF0066CC"}};
    if (name==="Icon") sheet.addConditionalFormatting({ref:"A2:A6",rules:[{type:"iconSet",priority:1,
      iconSet:"3Arrows",cfvo:[0,2,4].map(value=>({type:"num",value}))}]});
    if (name==="Merged") sheet.mergeCells("A2:A3");
  }
  return new Uint8Array(await book.xlsx.writeBuffer());
}
