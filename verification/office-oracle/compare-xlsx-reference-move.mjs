import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {cases,gridCases} from "./xlsx-reference-move-cases.mjs";

for (const [stage,suffix] of ["","-again"].entries()) {
  const report=JSON.parse(await readFile("node_modules/.cache/hanabok-xlsx-881"+suffix+"-excel.json","utf8"));
  assert.equal(report.cases.length,cases.length+gridCases.length);
  for (const [name,list] of [["Data",cases],["Grid",gridCases]]) {
    for (const [address,formula,first,second] of list) {
      const cell=report.cases.find(row=>row.sheet===name && row.address===address);
      assert.equal(cell.formula,"="+formula,name+"!"+address);
      assert.equal(cell.value,stage?second:first,formula);
    }
  }
  console.log("Excel "+report.version+"."+report.build+" "+suffix+" "+report.cases.length+" formulas and values matched");
}
