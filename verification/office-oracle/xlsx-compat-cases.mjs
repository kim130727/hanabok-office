import {pathToFileURL} from "node:url";
import {galleryFixture,galleryWorkbook,writeGalleryWorkbook} from "./xlsx-gallery-cases.mjs";
import {aggregateBook} from "./xlsx-aggregate-cases.mjs";

export const {baseline,cases}=await galleryFixture("compat","compatFunctions");
export const equivalents={
  FDIST:"F.DIST.RT",
  FINV:"F.INV.RT",
  FTEST:"F.TEST",
  GAMMADIST:"GAMMA.DIST",
  GAMMAINV:"GAMMA.INV",
  HYPGEOMDIST:"HYPGEOM.DIST",
  LOGINV:"LOGNORM.INV",
  LOGNORMDIST:"LOGNORM.DIST",
  NEGBINOMDIST:"NEGBINOM.DIST",
  NORMDIST:"NORM.DIST",
};

// F and G contain the original and gallery formulas. Recalculate the modern
// equivalents independently in H so comparing two legacy spellings cannot pass.
async function comparisonBook() {
  const book=await aggregateBook();
  const {sheets,version}=book.readCells({ranges:[]});
  const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"H1:H"+cases.length}};
  const formulas=cases.map(({formula})=>{
    const legacy=formula.slice(0,formula.indexOf("("));
    const modern=equivalents[legacy]+formula.slice(legacy.length);
    // The old spellings have no cumulative argument. Match their fixed
    // probability mass or CDF instead of using an optional default.
    if (legacy==="LOGNORMDIST") return [modern.slice(0,-1)+",TRUE)"];
    if (legacy==="HYPGEOMDIST"||legacy==="NEGBINOMDIST") return [modern.slice(0,-1)+",FALSE)"];
    return [modern];
  });
  const result=book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas}]});
  if (!result.ok) {
    book.dispose();
    throw Error(JSON.stringify(result.failure));
  }
  return book;
}
export const compatWorkbook=()=>galleryWorkbook(cases,comparisonBook);

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await writeGalleryWorkbook(cases,751,comparisonBook);
