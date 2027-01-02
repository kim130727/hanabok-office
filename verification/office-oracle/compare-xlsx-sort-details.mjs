import {readFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {cases} from "./xlsx-sort-details-cases.mjs";

for (const suffix of ["","-again"]) {
  const path="node_modules/.cache/hanabok-xlsx-1011"+suffix+"-excel.json";
  const {cases:rows}=JSON.parse(await readFile(path,"utf8"));
  assert.equal(rows.length,10);
  for(const [i,[name,,ids]] of cases.entries()) {
    const row=rows[i];
    assert.equal(row.sheet,name);
    assert.deepEqual(row.ids,ids);
    assert.ok(row.hidden);
    assert.equal(row.key,name==="Across"?"$B$1:$F$1":"$A$2:$A$6");
    if (name!=="Across") {
      assert.equal(row.formula,"=B2*10+$E$1");
      assert.equal(row.total,ids[0]*10+(i===0 && suffix?5:1));
    }
  }
  assert.equal(rows[0].fill,0x8080ff);
  assert.equal(rows[1].font,0xcc6600);
  assert.ok(rows[9].merged);
  console.log(path,"45/45 IDs, 9 keys, 9 hidden positions and original merge");
}
