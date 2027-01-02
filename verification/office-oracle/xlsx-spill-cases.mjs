import {createRequire} from "node:module";
const ExcelJS=createRequire(import.meta.url)("exceljs");
import {strToU8,strFromU8,zipSync,unzipSync} from "fflate";
import {readZipEntries} from "../../src/adapters/office/ooxmlPackage.js";
import {arrayMetadata} from "../../src/adapters/office/xlsxFormulaOptions.js";

export const sheet="xl/worksheets/sheet1.xml";
export const xml=bytes=>strFromU8(unzipSync(bytes)[sheet]);
export async function sourceBytes() {
  const wb=new ExcelJS.Workbook();
  const tab=wb.addWorksheet("Data");
  tab.addRows([[5],[8],[11]]);
  tab.fillFormula("B1:B3","_xlfn.SEQUENCE(3,1,5,1)",[5,6,7],"array");
  tab.getCell("B2").numFmt="0.00";
  tab.getCell("B6").value=700;
  tab.getCell("D1").value={formula:"SUM(_xlfn.ANCHORARRAY(B1))",result:18};
  tab.getCell("E2").value={formula:"_xlfn.SINGLE(A1:A3)",result:8};
  tab.fillFormula("H1:H2","A1:A2*2",[10,16],"array");
  tab.mergeCells("J3:K3");
  tab.addTable({name:"Amounts",ref:"M2",columns:[{name:"Amount"}],rows:[[20],[30]]});
  const bytes=new Uint8Array(await wb.xlsx.writeBuffer());
  const parts=unzipSync(bytes),changes=new Map();
  if (!arrayMetadata(readZipEntries(bytes),changes)) throw Error("metadata");
  Object.assign(parts,Object.fromEntries(changes));
  parts[sheet]=strToU8(xml(bytes).replace('r="B1"','r="B1" cm="1"'));
  return zipSync(parts);
}
