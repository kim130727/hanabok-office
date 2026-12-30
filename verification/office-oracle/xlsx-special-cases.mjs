import {pathToFileURL} from "node:url";
import {galleryFixture,galleryWorkbook,writeGalleryWorkbook} from "./xlsx-gallery-cases.mjs";
import {complexBook} from "./xlsx-complex-cases.mjs";

export const {baseline,cases}=await galleryFixture("special","specialFunctions");
export const specialWorkbook=()=>galleryWorkbook(cases,complexBook);

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await writeGalleryWorkbook(cases,701,complexBook);
