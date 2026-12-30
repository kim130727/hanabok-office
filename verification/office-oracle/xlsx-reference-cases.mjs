import {pathToFileURL} from "node:url";
import {galleryFixture,galleryWorkbook,writeGalleryWorkbook} from "./xlsx-gallery-cases.mjs";

import ExcelJS from "exceljs";
import {openWorkbook} from "@betteroffice/xlsx";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";

export async function referenceBook() {
  const base=await mathWorkbook();
  const file=new ExcelJS.Workbook();
  try {await file.xlsx.load(base.save());}
  finally {base.dispose();}
  for (const name of ["두번째","다음 시트"]) {
    const sheet=file.addWorksheet(name);
    sheet.getCell("A1").value={formula:"1+2",result:3};
    if (name==="두번째") sheet.state="hidden";
  }
  return openWorkbook(new Uint8Array(await file.xlsx.writeBuffer()));
}

export const {baseline,cases}=await galleryFixture("reference","referenceFunctions");
export const referenceWorkbook=()=>galleryWorkbook(cases,referenceBook);

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await writeGalleryWorkbook(cases,491,referenceBook);
