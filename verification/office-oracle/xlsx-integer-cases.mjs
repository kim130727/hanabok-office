import ExcelJS from "exceljs";
import {readFile,writeFile,mkdir} from "node:fs/promises";
import {initWasm,openWorkbook} from "@betteroffice/xlsx";
import {pathToFileURL} from "node:url";

const inputs={
  "SUMSQ": [
    "3,4",
    "A1:A3",
    "\"3\",TRUE,2",
    "C1:C3",
    "1/0"
  ],
  "SUMX2MY2": [
    "A1:A3,B1:B3",
    "A1:A3,B1:B2",
    "C1:C3,B1:B3",
    "A1:A3,D1:D3"
  ],
  "SUMX2PY2": [
    "A1:A3,B1:B3",
    "A1:A3,B1:B2",
    "C1:C3,B1:B3",
    "A1:A3,D1:D3"
  ],
  "SUMXMY2": [
    "A1:A3,B1:B3",
    "A1:A3,B1:B2",
    "C1:C3,B1:B3",
    "A1:A3,D1:D3"
  ],
  "GCD": [
    "12,18,30",
    "12.9,18.8",
    "0,0",
    "-1,3",
    "\"12\",6",
    "A1:A3",
    "9007199254740992,4"
  ],
  "LCM": [
    "4,6,10",
    "4.9,6.4",
    "0,4",
    "-3,4",
    "\"4\",6",
    "A1:A3",
    "9007199254740992,4"
  ],
  "QUOTIENT": [
    "-7,3",
    "7,-3",
    "2,0",
    "\"7\",2",
    "\"abc\",2"
  ],
  "SIGN": [
    "-3.2",
    "0",
    "2",
    "\"-5\"",
    "\"abc\""
  ],
  "EVEN": [
    "3.1",
    "-3",
    "0",
    "\"4.3\"",
    "\"abc\""
  ],
  "ODD": [
    "-2.1",
    "0",
    "3",
    "\"4.3\"",
    "\"abc\""
  ]
};
export const formulas=Object.entries(inputs).flatMap(([fn,list])=>list.map(args=>fn+"("+args+")"));

export async function mathWorkbook() {
  await initWasm(await readFile(new URL("../../node_modules/@betteroffice/xlsx/dist/generated/xlsx_wasm_bg.wasm",import.meta.url)));
  const workbook=new ExcelJS.Workbook();
  const sheet=workbook.addWorksheet("Math");
  sheet.addRows([[3,1,3,1],[4,2,"x",2],[5,3,true,{formula:"1/0",result:{error:"#DIV/0!"}}]]);
  return openWorkbook(new Uint8Array(await workbook.xlsx.writeBuffer()));
}

export function evaluateCases(book) {
  const catalog=book.readCells({ranges:[]});
  const target={sheetId:catalog.sheets[0].sheetId,range:{kind:"a1",a1:"F1:F"+formulas.length}};
  const result=book.applyEdits({expectVersion:catalog.version,steps:[{op:"setFormulas",target,formulas:formulas.map(f=>[f])}]});
  if (!result.ok) throw Error(result.failure.message);
  return target;
}

if (process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url) {
  const book=await mathWorkbook();
  try {
    const target=evaluateCases(book);
    const values=book.readCells({ranges:[target]}).ranges[0].cells;
    const prefix="node_modules/.cache/hanabok-xlsx-401";
    await mkdir("node_modules/.cache",{recursive:true});
    await writeFile(prefix+".xlsx",book.save());
    await writeFile(prefix+".json",JSON.stringify(formulas.map((formula,i)=>({formula,result:values[i][0].value.value}))));
  } finally {book.dispose();}
}
