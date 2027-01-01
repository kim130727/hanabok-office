import {readFile} from "node:fs/promises";
import assert from "node:assert/strict";

for (const suffix of ["","-again"]) {
  const path="node_modules/.cache/hanabok-xlsx-961"+suffix+"-excel.json";
  const {cases}=JSON.parse(await readFile(path,"utf8"));
  assert.deepEqual(cases.map(c=>c.value),["Growth",null,null,"Alpha Beta","Spacing","Long long content","Height","RTL",suffix?35:30,"Title","Title",7,7,"Archive"]);
  for (const cell of cases.slice(0,3)) assert.equal(cell.horizontal,7);
  assert.equal(cases[3].horizontal,-4130);
  assert.equal(cases[4].horizontal,-4117);
  assert.equal(cases[5].shrink,true);
  assert.equal(cases[5].wrap,false);
  assert.equal(cases[6].vertical,-4117);
  assert.equal(cases[7].direction,-5004);
  assert.equal(cases[9].merged,"$G$5:$I$7");
  assert.equal(cases[10].merged,"$L$5:$M$7");
  console.log(path,"14/14");
}
