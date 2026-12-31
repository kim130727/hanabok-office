import {pathToFileURL} from "node:url";
import {galleryFixture,galleryWorkbook,writeGalleryWorkbook} from "./xlsx-gallery-cases.mjs";
import {aggregateBook} from "./xlsx-aggregate-cases.mjs";

export const {baseline,cases}=await galleryFixture("classic","classicFunctions");
export const equivalents={
  BETADIST:"BETA.DIST",
  BETAINV:"BETA.INV",
  BINOMDIST:"BINOM.DIST",
  CHIDIST:"CHISQ.DIST.RT",
  CHIINV:"CHISQ.INV.RT",
  CHITEST:"CHISQ.TEST",
  CONFIDENCE:"CONFIDENCE.NORM",
  COVAR:"COVARIANCE.P",
  CRITBINOM:"BINOM.INV",
  EXPONDIST:"EXPON.DIST",
};

// F and G contain the original and gallery formulas. Recalculate the modern
// equivalents independently in H so comparing two legacy spellings cannot pass.
async function comparisonBook() {
  const book=await aggregateBook();
  const {sheets,version}=book.readCells({ranges:[]});
  const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"H1:H"+cases.length}};
  const formulas=cases.map(({formula})=>{
    // BETADIST always returns a CDF. BETA.DIST adds a fourth argument
    // before the optional bounds. Fixture inputs are scalar tokens only.
    const modern=formula.replace(/^[A-Z]+/,name=>equivalents[name]);
    return [modern.replace(/^(BETA\.DIST\([^,]+,[^,]+,[^,)]+)/,"$1,TRUE")];
  });
  const result=book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas}]});
  if (!result.ok) {
    book.dispose();
    throw Error(JSON.stringify(result.failure));
  }
  return book;
}
export const classicWorkbook=()=>galleryWorkbook(cases,comparisonBook);

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await writeGalleryWorkbook(cases,741,comparisonBook);
