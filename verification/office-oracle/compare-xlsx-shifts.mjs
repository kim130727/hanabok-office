import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
for (const [suffix,value] of [["",11],["-again",111]]) {
  const report=JSON.parse(await readFile("node_modules/.cache/hanabok-xlsx-841"+suffix+"-excel.json","utf8"));
  const expected={A1:value,A3:31,A4:21,A5:41,A6:21,A7:51,B2:22,C2:23,D2:22,F2:22,H1:value+23,I1:value+186};
  assert.deepEqual(Object.fromEntries(report.cases.map(c=>[c.address,c.value])),expected);
  const cells=Object.fromEntries(report.cases.map(c=>[c.address,c]));
  for (const c of ["B2","D2","F2"]) assert.equal(cells[c].format,"0.00");
  assert.equal(cells.H1.formula,"=C2+$A$1");
  assert.equal(cells.I1.formula,"=SUM(A1:A7)");
  assert.equal(report.ref,"=Data!C2");
  assert.equal(report.linked,23);
  assert.ok(report.rowHidden && report.colHidden);
  assert.equal(report.height,24);
  console.log("Excel "+report.version+"."+report.build+" "+suffix+" 12/12, Check!A1=23, SUM="+cells.I1.value);
}
