import {readFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {cases,base} from "./xlsx-structured-table-cases.mjs";

for (const suffix of ["","-again"]) {
  const path="node_modules/.cache/hanabok-xlsx-1041"+suffix+"-excel.json";
  const {cases:rows}=JSON.parse(await readFile(path,"utf8"));
  assert.equal(rows.length,cases.length);
  for (const [i,[name,,range,count,total]] of cases.entries()) {
    const row=rows[i];
    assert.equal(row.sheet,name);
    assert.equal(row.name,base(i).table);
    assert.equal(row.range,range,name);
    assert.equal(row.count,count,name);
    assert.equal(row.filter,i!==9,name);
    assert.equal(row.total,total!==undefined,name);
    if (total!==undefined) assert.equal(row.first,total,name);
    if (i===7) assert.equal(row.second,8);
    if (i===1 || i===2) assert.equal(row.headers[3],i===1?"Extra":"Bonus");
    assert.equal(row.headers[1],i===3?"Points":i===4?"Qty":"Score");
    if (i===4) assert.match(row.sum,/^#/);
    else assert.equal(Number(row.sum),i===0?70:30,name);
    assert.equal(row.marker,suffix && !i?"Changed":"Keep");
  }
  console.log(path,"10/10 tables matched");
}
