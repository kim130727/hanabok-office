import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {expected,options} from "./xlsx-recalculation-cases.mjs";

for (const [suffix,x,p] of [["",10,5],["-again",20,7]]) {
  const report=JSON.parse(await readFile("node_modules/.cache/hanabok-xlsx-901"+suffix+"-excel.json","utf8"));
  const values=expected(x,p).flat();
  assert.equal(report.cases.length,values.length);
  assert.ok(report.iteration);
  assert.equal(report.count,options.count);
  assert.ok(Math.abs(report.delta-options.delta)<1e-12);
  for (const [i,cell] of report.cases.entries()) {
    const actual=cell.value;
    if (typeof actual==="number") assert.ok(Math.abs(actual-values[i])<0.00001,cell.address+" "+actual+" vs "+values[i]);
    else assert.equal(actual,values[i],cell.address);
  }
  console.log("Excel "+report.version+"."+report.build+" "+suffix+" "+values.length+" checks matched, calculation "+report.mode);
}
