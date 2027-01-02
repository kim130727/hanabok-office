import {readFile} from "node:fs/promises";
import assert from "node:assert/strict";

for (const suffix of ["","-again"]) {
  const path="node_modules/.cache/hanabok-xlsx-1001"+suffix+"-excel.json";
  const {cases}=JSON.parse(await readFile(path,"utf8"));
  assert.deepEqual(cases.map(c=>c.value),[16,16,suffix?21:11,suffix?25:15,suffix?29:19,suffix?33:23,
    "완료","준비","검토","일요일","월요일","1월","2월",1,2,110,121,45299.5,45300.5,10,15,20,25,30,8,11,331,"Archive"]);
  assert.equal(cases[0].formula,"16");
  assert.equal(cases[0].code,"0.00");
  assert.equal(cases[3].formula,"=B2+4");
  for (const c of cases.slice(2,4)) {
    assert.ok(c.bold);
    assert.ok(c.code.includes("kg"));
  }
  assert.equal(cases[4].formula,"=B2+$B$1");
  assert.ok(cases[4].italic);
  assert.equal(cases[4].code,"0.000");
  assert.match(cases[17].code,/yyyy-mm-dd/i);
  assert.equal(cases[26].formula,"=SUM(H1:H3)");
  console.log(path,"28/28");
}
