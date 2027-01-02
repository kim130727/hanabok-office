import {createRequire} from "node:module";
export {xml} from "./xlsx-cell-style-cases.mjs";
const ExcelJS=createRequire(import.meta.url)("exceljs");
export const base={range:"B1:D8",key:"C"};
const first={op:"greaterThanOrEqual",value:"20"},second={op:"lessThan",value:"50"};
export const cases=[
  ["Blank",{mode:"blank"},[3,6]],
  ["Nonblank",{mode:"nonblank"},[2,4,5,7,8]],
  ["Both",{mode:"and",first,second},[3,4,5]],
  ["Either",{mode:"or",first:{op:"lessThan",value:"20"},second:{op:"greaterThanOrEqual",value:"50"}},[2,6,7,8]],
  ["Top",{mode:"top",amount:2},[6,7,8]],
  ["Bottom",{mode:"bottom",amount:2},[2,3]],
  ["Percent",{mode:"percent",amount:25},[8]],
  ["Average",{mode:"average"},[5,6,7,8]],
  ["Color",{mode:"color",sample:"C3"},[3,7]],
  ["Icon",{mode:"icon",sample:"C6"},[6,7,8]]
];

export async function sourceBytes() {
  const book=new ExcelJS.Workbook();
  for (const [name] of cases) {
    const sheet=book.addWorksheet(name);
    sheet.addRow([null,"Item","Score","Note"]);
    const keys=["Blank","Nonblank"].includes(name)?["A",null,0,"B",null,"C",2]:[10,20,30,40,50,50,60];
    keys.forEach((key,i)=>sheet.addRow([null,i+1,key,"Row "+(i+2)]));
    if (name==="Blank") sheet.autoFilter=base.range;
    if (name==="Both") sheet.getCell("C4").value={formula:"B4*10",result:30};
    if (name==="Color") for (const r of [3,7]) sheet.getCell("C"+r).fill={type:"pattern",pattern:"solid",fgColor:{argb:"FF43B592"}};
    if (name==="Icon") sheet.addConditionalFormatting({ref:"C2:C8",rules:[{type:"iconSet",priority:1,
      iconSet:"3Arrows",cfvo:[0,25,50].map(value=>({type:"num",value}))}]});
  }
  book.addWorksheet("Archive").getCell("A1").value="Keep";
  return new Uint8Array(await book.xlsx.writeBuffer());
}
