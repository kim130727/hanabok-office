import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
const group=JSON.parse(await readFile("node_modules/.cache/hanabok-xlsx-851-group-excel.json","utf8"));
assert.equal(group.active,"North");
assert.deepEqual(group.selected,["North","South"]);
assert.deepEqual(group.cases.map(c=>c.b),[8,1,8,1,1,1]);
console.log("Excel group North + South, active North");
for (const [suffix,b] of [["",8],["-again",14]]) {
  const report=JSON.parse(await readFile("node_modules/.cache/hanabok-xlsx-851"+suffix+"-excel.json","utf8"));
  assert.deepEqual(report.selected,["North (3)"]);
  assert.equal(report.active,"North (3)");
  assert.equal(report.ref,"=North!B2+East!B2");
  assert.deepEqual(report.cases.map(c=>c.name),["North","Vault","East","Archive","West","North (2)","North (3)"]);
  assert.deepEqual(report.cases.map(c=>c.visible),[-1,2,-1,0,-1,-1,-1]);
  assert.deepEqual(report.cases.map(c=>c.b),[b,1,8,1,1,1,8]);
  assert.deepEqual(report.cases.map(c=>c.c),[10+b,21,38,41,51,61,18]);
  for (const c of report.cases) assert.equal(c.format,"0.00");
  assert.equal(report.cases[1].d,"preserve");
  assert.equal(report.cases[4].d,b+8);
  console.log("Excel "+report.version+"."+report.build+" "+suffix+" 7/7 sheets, West!D2="+(b+8));
}
