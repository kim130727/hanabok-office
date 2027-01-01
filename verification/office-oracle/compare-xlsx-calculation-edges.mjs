import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {cases} from "./xlsx-calculation-edges-cases.mjs";

for (const [stage,suffix] of ["","-again"].entries()) {
  const report=JSON.parse(await readFile("node_modules/.cache/hanabok-xlsx-891"+suffix+"-excel.json","utf8"));
  assert.equal(report.cases.length,cases.length);
  for (const [i,c] of report.cases.entries()) {
    const [formula,first,second]=cases[i];
    assert.equal(c.formula,"="+formula,"B"+(i+1));
    assert.equal(c.value,stage?second:first,formula);
  }
  console.log("Excel "+report.version+"."+report.build+" "+suffix+" "+cases.length+" formulas and values matched");
}
