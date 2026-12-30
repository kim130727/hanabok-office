import {openWorkbook} from "@betteroffice/xlsx";
import {writeFile} from "node:fs/promises";
import {pathToFileURL} from "node:url";
import {mathWorkbook} from "./xlsx-integer-cases.mjs";
import {importTsModule} from "../import-ts.mjs";

const {matrixFunctions,mathPlan}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const inputs={
  RAND:[""],
  RANDBETWEEN:["1,6","-10,-2","7,7","5,1","B1,A1","\"abc\",2","1.7,1.95"],
  ROMAN:["1","0","-1","3999","4000","499,0","499,1","499,2","499,3","499,4","499,TRUE","499,FALSE","9,5","3.9","A1","\"abc\""],
  ARABIC:["\"XIV\"","\"mcmxcix\"","\"ID\"","\"-X\"","\"\"","\"ABC\"","\"IIII\"","\"IL\"","\"  IX\"","C2","D3"],
  BASE:["255,16,4","0,2","15,2,8","36,36","-1,10","5,1","5,37","12,10,-1","5,2,256","10.5,2","A1,B2","\"x\",2"],
  DECIMAL:["\"FF\",16","\"ff\",16","\"1010\",2","\"Z\",36","\"00FF\",16","\"Z\",2","\"2\",1","\"2\",37","\"-10\",10","\"abc\",16","101,2","\"100\",B2","D3,10"],
  MDETERM:["A1:B2","A2:B3","A1","C1:D2","E1:F2"],
  MINVERSE:["A1:B2","A2:B3","E1:F2","C1:D2","A1:A1"],
  MMULT:["A1:B2,A1:B2","A1:B3,A1:B2","A1:B1,A1:A2","A1:A3,B1:B1","A1:B1,C1:C2"],
  MUNIT:["1","2","3"],
};
export const cases=Object.entries(inputs).flatMap(([name,args])=>args.map(raw=>({name,raw}))).map(({name,raw},i)=>{
  const address="H"+(4*i+1);
  const entry=matrixFunctions.find(e=>e.name===name);
  const plan=mathPlan(entry,raw,address);
  // Numeric expectations for volatile cells are intervals, never a recorded random draw.
  const bounds={"RAND()":[0,1],"RANDBETWEEN(1,6)":[1,6],"RANDBETWEEN(-10,-2)":[-10,-2],
    "RANDBETWEEN(7,7)":[7,7],"RANDBETWEEN(B1,A1)":[1,3],"RANDBETWEEN(1.7,1.95)":[2,2]}[plan.formula];
  return {...plan,bounds};
});

export async function matrixWorkbook() {
  const book=await mathWorkbook();
  try {
    const {sheets,version}=book.readCells({ranges:[]});
    const target=a1=>({sheetId:sheets[0].sheetId,range:{kind:"a1",a1}});
    const steps=[{range:"E1:F2",formulas:[["1","2"],["2","4"]]},...cases]
      .map(({range,formulas})=>({op:"setFormulas",target:target(range),formulas}));
    const result=book.applyEdits({expectVersion:version,steps});
    if (!result.ok) throw Error(JSON.stringify(result.failure));
    function read(handle) {
      return cases.map(({range})=>handle.readCells({ranges:[target(range)]}).ranges[0].cells
        .map(row=>row.map(c=>({formula:c.formula,value:c.value.value}))));
    }
    const before=read(book);
    const bytes=book.save();
    const reopened=openWorkbook(bytes);
    try {return {bytes,before,after:read(reopened)};}
    finally {reopened.dispose();}
  } finally {book.dispose();}
}

if (process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href) {
  const {bytes,after}=await matrixWorkbook();
  const prefix="node_modules/.cache/hanabok-xlsx-441";
  await writeFile(prefix+".xlsx",bytes);
  await writeFile(prefix+".json",JSON.stringify(cases.map(({formula,range,bounds},i)=>({
    formula,range,bounds,cells:after[i].flat(),
  }))));
}
