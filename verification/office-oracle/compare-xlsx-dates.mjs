import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const baseline=JSON.parse(readFileSync(new URL("./xlsx-dates-baseline.json",import.meta.url),"utf8"));
for (const base of [1900,1904]) {
  for (const suffix of ["","-again"]) {
    const actual=JSON.parse(readFileSync("node_modules/.cache/hanabok-xlsx-811-"+base+suffix+"-excel.json","utf8"));
    assert.equal(actual.date1904,base===1904);
    assert.deepEqual(actual.cases,baseline[base].cases);
    console.log("Excel",actual.version,actual.build,base+suffix,"compared",actual.cases.length,"serials and displays");
  }
}
