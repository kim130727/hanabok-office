import ExcelJS from "exceljs";
import {openWorkbook} from "@betteroffice/xlsx";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";
import {calculateWorkbook} from "../../src/adapters/office/xlsxCalculation.js";

export const request={mode:"auto",iterate:false,count:100,delta:0.001,scope:"rebuild"};
export const context={nowSerial:46000,randSeed:17};

export async function sourceBytes(rows) {
  const wb=new ExcelJS.Workbook();
  const sheet=wb.addWorksheet("Inputs");
  for (let i=1;i<=rows;i++) sheet.getCell("A"+i).value=i;
  function set(tab,address,formula) {
    tab.getCell(address).value={formula,result:-1};
  }
  set(sheet,"B1","SUM(A1:A50000)");
  set(sheet,"C1",'COUNTIF(A1:A50000,">0")');
  set(sheet,"D1","B1+C1");
  sheet.fillFormula("E1:E3","_xlfn.SEQUENCE(3,1,A1,1)",[91,92,93],"array");
  sheet.getCell("E2").numFmt="0.00";
  set(sheet,"F1","SUM(E1:E3)");
  let prev="Inputs!D1";
  for (let i=2;i<=32;i++) {
    const tab=wb.addWorksheet("Stage"+i);
    set(tab,"A1",prev+"+1");
    prev=tab.name+"!A1";
  }
  return new Uint8Array(await wb.xlsx.writeBuffer());
}

export function snapshot(book,moved=false) {
  const sheets=book.readCells({ranges:[]}).sheets;
  const ranges=[[0,moved?"G1":"B1"],[0,"C1"],[0,"D1"],[31,"A1"],[0,"E1"],[0,"E2"],[0,"E3"],[0,"F1"]]
    .map(([i,a1])=>({sheetId:sheets[i].sheetId,range:{kind:"a1",a1}}));
  return book.readCells({ranges}).ranges.map(r=>r.cells[0][0].value.value);
}

export function expected(rows,start=1) {
  const sum=rows*(rows+1)/2+start-1;
  return [sum,rows,sum+rows,sum+rows+31,start,start+1,start+2,3*start+3];
}

export async function exercise(rows) {
  (await mathWorkbook()).dispose();
  const timings={},progress=[];
  function time(label,fn) {
    const start=performance.now();
    const result=fn();
    timings[label]=+(performance.now()-start).toFixed(2);
    return result;
  }
  const source=await sourceBytes(rows);
  const start=performance.now();
  const first=await calculateWorkbook(source,"Inputs",request,p=>progress.push(p));
  timings.rebuild=+(performance.now()-start).toFixed(2);
  const book=openWorkbook(first,{calculation:context});
  try {
    const initial=snapshot(book);
    time("unrelated",()=>book.editCell(0,0,9,"42"));
    const unrelated=snapshot(book);
    const moved=time("move",()=>book.moveRange(0,"B1","G1")).applied;
    book.editCell(0,1,0,"=1/0");
    const errors=snapshot(book,true);
    book.editCell(0,1,0,"2");
    time("related",()=>book.editCell(0,0,0,"5"));
    const edited=snapshot(book,true);
    const second=book.save();
    return {first,second,source,initial,unrelated,moved,errors,edited,timings,progress};
  } finally {book.dispose();}
}
