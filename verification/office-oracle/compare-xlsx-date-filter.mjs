import {readFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {cases} from "./xlsx-date-filter-cases.mjs";

for (const suffix of ["","-again"]) {
  const path="node_modules/.cache/hanabok-xlsx-1031"+suffix+"-excel.json";
  const {cases:rows}=JSON.parse(await readFile(path,"utf8"));
  assert.equal(rows.length,cases.length);
  for(const [i,[name,,expected]] of cases.entries()) {
    const row=rows[i];
    assert.equal(row.sheet,name);
    assert.equal(row.range,"$B$1:$D$8");
    assert.ok(row.on);
    assert.equal(row.other,name==="Again",name+" second condition");
    if (i<6) assert.equal(row.operator,11,name);
    assert.deepEqual(row.visible,expected,name+" on open");
    assert.deepEqual(row.reapplied,expected,name+" after ApplyFilter");
  }
  assert.equal(rows[0].first,suffix?"Changed":"Row 2");
  console.log(path,"10/10 on open and 10/10 after ApplyFilter");
}
