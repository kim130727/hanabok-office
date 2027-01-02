import {writeFile,mkdir} from "node:fs/promises";
import {versionBook,expected,protectedFormulas} from "./xlsx-version-cases.mjs";

const prefix="node_modules/.cache/hanabok-xlsx-781";
await mkdir("node_modules/.cache",{recursive:true});
await writeFile(prefix+".xlsx",await versionBook(true));
const cells={};
for (const [address,rows] of Object.entries(expected)) {
  const row=Number(address.slice(1));
  rows.forEach((line,i)=>line.forEach((v,j)=>{
    cells[String.fromCharCode(address.charCodeAt(0)+j)+(row+i)]=v;
  }));
}
const formulas=protectedFormulas.map(f=>"=IF(FALSE,"+f.replaceAll("_xlfn.","")+",0)");
await writeFile(prefix+".json",JSON.stringify({cells,formulas}));
