import {readFile} from "node:fs/promises";
import assert from "node:assert/strict";

for (const [suffix,result] of Object.entries({
  small:[10,12,null,null,700,22,8,10,16],
  large:[10,12,14,16,700,52,8,10,16],
  deleted:[null,null,null,null,700,"#REF!",8,10,16],
  created:[5,6,7,null,700,18,8,10,16]
})) {
  const path="node_modules/.cache/hanabok-xlsx-921-"+suffix+"-excel.json";
  const {cases}=JSON.parse(await readFile(path,"utf8"));
  assert.deepEqual(cases.map(c=>c.value),result);
  assert.equal(cases[5].formula,"=SUM(B1#)");
  assert.equal(cases[6].formula,"=@A1:A3");
  console.log(suffix,"9/9");
}
