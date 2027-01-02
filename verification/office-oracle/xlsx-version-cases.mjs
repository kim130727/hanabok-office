import ExcelJS from "exceljs";
import {openWorkbook} from "@betteroffice/xlsx";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";
import {importTsModule} from "../import-ts.mjs";
import {readExternalIndex,assertExternalPreserved} from "../../src/adapters/office/xlsxExternalFunctions.js";
import {normalizeXlsxFormulaCaches} from "../../src/adapters/office/xlsxFormulaCaches.js";

export const {versionFunctions,mathPlan,insertMath,readDestination,readFormulaPreview}=
  await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
export const entry=name=>versionFunctions.find(e=>e.name===name);
export const protectedFormulas=[
  "_xlfn.STOCKHISTORY(\"TEST\",1,2)",
  "_xlfn.IMAGE(\"offline\")",
  "_xlfn.TRANSLATE(\"offline\",\"en\",\"ko\")",
  "GETPIVOTDATA(\"Value\",D1)",
  "_xlfn.FIELDVALUE(A1,\"Name\")"
];
export const labels=[["A",10,"X"],["B",20,"Y"],["A",30,"Y"],["B",40,"X"],["A",50,"X"]];
export const samples=["한글 문서~","😀한/가",' !\"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~',"100%","가,나","a+b=c","~","A_B-9.0",
  ...Array.from({length:95},(_,i)=>String.fromCharCode(32+i))];
export const encoded=text=>encodeURIComponent(text).replace(/[!'()*~]/g,c=>"%"+c.charCodeAt(0).toString(16).toUpperCase());

export async function sourceBytes(offline=false) {
  const wb=new ExcelJS.Workbook(),sheet=wb.addWorksheet("계산");
  sheet.addRows(labels);
  samples.forEach((text,i)=>sheet.getCell("P"+(i+1)).value=text);
  sheet.getCell("R1").value={error:"#N/A"};
  sheet.getCell("R2").value="#CONNECT!";
  sheet.getCell("R3").value=42;
  sheet.getCell("R4").value={error:"#DIV/0!"};
  if (!offline) {
    sheet.getCell("R5").value={error:"#CONNECT!"};
    sheet.getCell("R6").value={error:"#BLOCKED!"};
  }
  const data=wb.addWorksheet("원본");
  protectedFormulas.forEach((f,i)=>{
    data.getCell("A"+(i+1)).value=offline?{formula:"IF(FALSE,"+f+",0)",result:0}:
      {formula:f,result:i===0?{error:"#CONNECT!"}:i+1};
  });
  return new Uint8Array(await wb.xlsx.writeBuffer());
}

export async function put(book,name,args,row,col,replace=false) {
  const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
  const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
  const dest=await readDestination(api,{sheetId,cells:{anchor:{row,col}}});
  return insertMath(api,dest,entry(name),args,replace);
}

export const expected={
  F1:[["A",90],["B",60]],
  F4:[["A",3],["B",2]],
  F7:[["A",30],["B",30]],
  I1:[["","X","Y"],["A",60,30],["B",40,20]],
  I5:[["","X","Y"],["A",2,1],["B",1,1]],
  I9:[["","X","Y"],["A",30,30],["B",40,20]],
  M1:labels,
  M8:[["A",10],["B",20],["A",30],["B",40],["A",50]],
  Q1:samples.map(t=>[encoded(t)]),
  S1:[[true],[false],[false],[true]]
};

export async function versionBook(offline=false) {
  (await mathWorkbook()).dispose();
  const original=await sourceBytes(offline);
  const book=openWorkbook(original);
  try {
    for (const [i,agg] of ["SUM","COUNT","AVERAGE"].entries()) {
      await put(book,"GROUPBY","A1:A5,B1:B5,"+agg+",0,0",i*3,5);
      await put(book,"PIVOTBY","A1:A5,C1:C5,B1:B5,"+agg+",0,0,,0",i*4,8);
    }
    await put(book,"TRIMRANGE","A1:E7",0,12);
    await put(book,"TRIMRANGE","A1:B7,2,0",7,12);
    for (let i=0;i<samples.length;i++) await put(book,"ENCODEURL","P"+(i+1),i,16);
    for (let i=0;i<(offline?4:6);i++) await put(book,"ISERROR","R"+(i+1),i,18);
    return assertExternalPreserved(readExternalIndex(original),normalizeXlsxFormulaCaches(book.save()));
  } finally {book.dispose();}
}
