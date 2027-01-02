import {readFile} from "node:fs/promises";
import assert from "node:assert/strict";

const expected=JSON.parse(await readFile(new URL("./xlsx-options-baseline.json",import.meta.url),"utf8"));
for (const suffix of ["","-again"]) {
  const actual=JSON.parse(await readFile("node_modules/.cache/hanabok-xlsx-791"+suffix+"-excel.json","utf8"));
  assert.deepEqual(actual.cases,expected.cases);
  console.log("Compared",actual.cases.length,"formulas and",actual.cases.reduce((n,c)=>n+c.values.length,0),"cells");
}
