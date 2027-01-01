import {createRequire} from "node:module";
const ExcelJS=createRequire(import.meta.url)("exceljs");

export async function sourceBytes() {
  const wb=new ExcelJS.Workbook();
  const sheet=wb.addWorksheet("편집");
  for (let i=1;i<=6;i++) sheet.getColumn(i).width=18;
  sheet.addRows([
    ["기준",1,2,"안쪽","바깥","링크"],
    ["두 줄",3,4,5,6,7],
    ["유지",8,9,10,11,12],
    [13,14,15,16,17,18],
    [19,20,21,22,23,24]
  ]);
  sheet.getRow(2).height=42;
  sheet.getCell("G1").value={formula:"SUM(B2:C3)",result:24};
  sheet.getCell("G2").value={formula:"D4+F5",result:40};
  sheet.getCell("Z4").value="끝";
  sheet.getCell("F100").value="끝";
  for (const ref of ["D1","E1","D4","F5","B2","B3"]) {
    const cell=sheet.getCell(ref);
    cell.font={bold:true,color:{argb:"FF004080"}};
    cell.numFmt="0.00";
  }
  for (const ref of ["D1","E1"]) {
    sheet.getCell(ref).note="메모 "+ref;
    sheet.getCell(ref).value={text:"표시 "+ref,hyperlink:"https://example.org/"+ref};
  }
  const other=wb.addWorksheet("보존");
  other.getCell("D1").value="다른 시트";
  other.getCell("D1").note="보존할 메모";
  return new Uint8Array(await wb.xlsx.writeBuffer());
}
