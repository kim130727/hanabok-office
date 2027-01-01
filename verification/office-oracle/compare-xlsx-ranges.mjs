import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
const values=["기준","첫줄\n다음","유지",12,12,12,12,48,0,null,null,null,null,null,null,19,"표시 D1","표시 E1"];
for (const suffix of ["","-again"]) {
  const {version,build,cases}=JSON.parse(readFileSync("node_modules/.cache/hanabok-xlsx-821"+suffix+"-excel.json","utf8"));
  assert.deepEqual(cases.map(c=>c.value),values);
  for (const c of cases) {
    assert.equal(c.formula,({G1:"=SUM(B2:C3)",G2:"=D4+F5"})[c.address]??null,c.address);
    assert.equal(c.wrap,c.address==="A2",c.address);
    assert.equal(c.note,c.address==="E1",c.address);
    assert.equal(c.links,c.address==="E1"?1:0,c.address);
    const styled=["B2","B3","D4","F5","E1"].includes(c.address);
    assert.equal(c.bold,styled,c.address);
    assert.equal(c.format==="G/표준"?"General":c.format,styled?"0.00":"General",c.address);
  }
  console.log("Excel",version,build,suffix,cases.length,"cells matched");
}
