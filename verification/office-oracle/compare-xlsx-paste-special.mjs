import {readFile} from "node:fs/promises";
import assert from "node:assert/strict";

for (const suffix of ["","-again"]) {
  const path="node_modules/.cache/hanabok-xlsx-991"+suffix+"-excel.json";
  const {cases}=JSON.parse(await readFile(path,"utf8"));
  assert.deepEqual(cases.map(c=>c.value),[24,9,16,80,5,16,suffix?50:45,"Width","Copy","Target",8,16,"Origin",null,125,2,"Archive"]);
  assert.equal(cases[0].code,"0.00");
  assert.equal(cases[5].formula,"16");
  assert.equal(cases[6].formula,"=C4+$A4+D$1+$A$1");
  for (const c of cases.slice(5,7)) {
    assert.ok(c.italic);
    assert.ok(c.code.includes("kg"));
  }
  assert.equal(cases[7].width,cases[15].width);
  assert.equal(cases[8].bottom,-4119);
  assert.equal(cases[8].left,-4142);
  assert.ok(cases[8].bold);
  assert.equal(cases[9].note,"Review this");
  assert.equal(cases[12].note,"Review this");
  assert.equal(cases[13].note,"Keep this");
  assert.equal(cases[10].validation,"=C7");
  assert.equal(cases[10].limit,"=$A$1+10");
  console.log(path,"17/17");
}
