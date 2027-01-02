import {readFile} from "node:fs/promises";
import assert from "node:assert/strict";

for (const suffix of ["","-again"]) {
  const path="node_modules/.cache/hanabok-xlsx-941"+suffix+"-excel.json";
  const {cases}=JSON.parse(await readFile(path,"utf8"));
  assert.deepEqual(cases.map(c=>c.value),["Growth","Water","Original",suffix?35:30,"Archive"]);
  for (const [i,cell] of cases.slice(0,2).entries()) {
    assert.equal(cell.scheme,i+1);
    assert.equal(cell.color,-4105);
    assert.equal(cell.above,i===0);
    assert.equal(cell.below,i===1);
    assert.equal(cell.line,i?5:4);
    assert.equal(cell.theme,5+i);
    assert.ok(Math.abs(cell.tint-(i?-0.25:0.4))<0.001);
  }
  for (const cell of [cases[0],cases[1],cases[2],cases[4]]) {
    assert.ok(cell.bold);
    assert.ok(cell.outline);
    assert.ok(cell.shadow);
  }
  console.log(path,"5/5");
}
