import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";

for (const [suffix,a] of [["",10],["-again",12]]) {
  const report=JSON.parse(await readFile("node_modules/.cache/hanabok-xlsx-861"+suffix+"-excel.json","utf8"));
  assert.deepEqual(report.cases.map(c=>c.sheet),["Sales","East","Summary"]);
  assert.deepEqual(report.cases.map(c=>c.price),[2*a,40,60]);
  for (const c of report.cases) {
    assert.equal(c.units,a+5);
    assert.equal(c.deleted,"#NAME?");
    assert.equal(c.bonus,a+21);
    assert.equal(c.hidden,14);
  }
  const names=Object.fromEntries(report.names.map(n=>[n.name,n]));
  assert.equal(names["Sales!UnitPrice"].comment,"Sales price");
  assert.equal(names["East!UnitPrice"].expression,"=East!$A$1");
  assert.equal(names.UnitPrice.comment,"Global price");
  assert.equal(names.Units.comment,"Volume & count");
  assert.equal(names.Units.expression,"=Sales!$A$1:$A$3");
  assert.equal(names.HiddenFee.visible,false);
  assert.equal(names.HiddenFee.comment,"Do not change");
  assert.equal(names.BonusValue.expression,"=SUM(Sales!$A$1,East!$A$1)");
  assert.equal(names.OldFee,undefined);
  console.log("Excel "+report.version+"."+report.build+" "+suffix+" 15/15 cells, 6 names, SUM="+(a+5));
}
