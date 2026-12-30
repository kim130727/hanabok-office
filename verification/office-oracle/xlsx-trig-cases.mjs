import {pathToFileURL} from "node:url";
import {galleryFixture,galleryWorkbook,writeGalleryWorkbook} from "./xlsx-gallery-cases.mjs";

export const {baseline,cases}=await galleryFixture("trig","trigFunctions");
export const trigWorkbook=()=>galleryWorkbook(cases);

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await writeGalleryWorkbook(cases,421);
