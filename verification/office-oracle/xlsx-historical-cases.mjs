import {pathToFileURL} from "node:url";
import {galleryFixture,galleryWorkbook,writeGalleryWorkbook} from "./xlsx-gallery-cases.mjs";
import {aggregateBook} from "./xlsx-aggregate-cases.mjs";

export const {baseline,cases}=await galleryFixture("historical","historicalFunctions");
export const equivalents={
  NORMINV:"NORM.INV",
  NORMSDIST:"NORM.S.DIST",
  NORMSINV:"NORM.S.INV",
  POISSON:"POISSON.DIST",
  TDIST:"T.DIST.RT / T.DIST.2T",
  TINV:"T.INV.2T",
  TTEST:"T.TEST",
  WEIBULL:"WEIBULL.DIST",
  ZTEST:"Z.TEST",
  CEILING:"CEILING.MATH",
};

// F and G contain the original and gallery formulas. Recalculate the modern
// equivalents independently in H so comparing two legacy spellings cannot pass.
async function comparisonBook() {
  const book=await aggregateBook();
  const {sheets,version}=book.readCells({ranges:[]});
  const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"H1:H"+cases.length}};
  const formulas=cases.map(({formula})=>{
    const legacy=formula.slice(0,formula.indexOf("("));
    // These fixtures use flat scalar tokens. Express the legacy domains
    // explicitly where a modern function also accepts additional inputs.
    const [x,y,t]=formula.slice(legacy.length+1,-1).split(",");
    if (legacy==="TDIST") {
      const tails=`TRUNC(${t}+0)`;
      return [`IF(OR(${x}+0<0,TRUNC(${y}+0)<1,${tails}<1,${tails}>2),#NUM!,`+
        `IF(${tails}=1,T.DIST.RT(${x},${y}),T.DIST.2T(${x},${y})))`];
    }
    if (legacy==="CEILING")
      return [`IF(AND(${x}+0>0,${y}+0<0),#NUM!,CEILING.MATH(${x},${y},--(${y}+0<0)))`];
    const modern=equivalents[legacy]+formula.slice(legacy.length);
    return [legacy==="NORMSDIST"?modern.slice(0,-1)+",TRUE)":modern];
  });
  const result=book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas}]});
  if (!result.ok) {
    book.dispose();
    throw Error(JSON.stringify(result.failure));
  }
  return book;
}
export const historicalWorkbook=()=>galleryWorkbook(cases,comparisonBook);

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  await writeGalleryWorkbook(cases,761,comparisonBook);
