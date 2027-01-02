import {readFile} from "node:fs/promises";
import assert from "node:assert/strict";
const prefix = "node_modules/.cache/hanabok-xlsx-801";
const expected = JSON.parse(await readFile(prefix+".json","utf8"));
for (const suffix of ["","-again"]) {
  const actual = JSON.parse(await readFile(prefix+suffix+"-excel.json","utf8"));
  assert.deepEqual(actual.cases,expected);
  console.log("Excel",actual.version,actual.build,"compared",actual.cases.length,"cell types, values and formulas");
}
