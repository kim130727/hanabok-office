import {createRequire} from "node:module";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
const ExcelJS=createRequire(import.meta.url)("exceljs");
export const styles="xl/styles.xml";
export const xml=(bytes,path=styles)=>strFromU8(unzipSync(bytes)[path]);
export const main={scheme:"major",auto:true,script:"superscript",underline:"singleAccounting",fill:4,tint:0.4,merge:true};
export const alternate={scheme:"minor",auto:true,script:"subscript",underline:"doubleAccounting",fill:5,tint:-0.25};

export async function sourceBytes() {
  const book=new ExcelJS.Workbook();
  const data=book.addWorksheet("Data"),other=book.addWorksheet("Archive");
  data.addRows([["Growth","Water","Original"],[10,20,{formula:"SUM(A2:B2)",result:30}]]);
  other.getCell("A1").value="Archive";
  for (const cell of [data.getCell("A1"),data.getCell("B1"),data.getCell("C1"),other.getCell("A1")]) {
    cell.font={name:"Arial",size:14,bold:true,color:{argb:"FF125640"},outline:true,shadow:true};
    cell.alignment={horizontal:"center",wrapText:true};
  }
  data.getCell("A2").numFmt="0.00";
  // Simulate a workbook with an identical extra cell XF in use on another sheet.
  const bytes=new Uint8Array(await book.xlsx.writeBuffer()),parts=unzipSync(bytes);
  const table=xml(bytes).match(/<cellXfs count="(\d+)">(.+?)<\/cellXfs>/);
  const records=table[2].match(/<xf\b[^>]*?(?:\/>|>.*?<\/xf>)/g);
  const duplicate=Number(table[1]);
  if (records.length!==duplicate) throw Error("Missing style record");
  parts[styles]=strToU8(xml(bytes).replace(table[0],'<cellXfs count="'+(duplicate+1)+'">'+table[2]+records[1]+'</cellXfs>'));
  const path="xl/worksheets/sheet2.xml";
  parts[path]=strToU8(xml(bytes,path).replace('r="A1" s="1"','r="A1" s="'+duplicate+'"'));
  return zipSync(parts);
}
