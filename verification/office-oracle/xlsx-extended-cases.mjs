import {pathToFileURL} from "node:url";
import {galleryFixture,galleryWorkbook,writeGalleryWorkbook} from "./xlsx-gallery-cases.mjs";
import {databaseBook} from "./xlsx-database-cases.mjs";

export const {baseline,cases}=await galleryFixture("extended","extendedFunctions");
export const extendedWorkbook=()=>galleryWorkbook(cases,databaseBook);

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await writeGalleryWorkbook(cases,721,databaseBook);
