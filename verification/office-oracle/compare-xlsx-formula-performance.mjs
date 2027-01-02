import {readFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {expected} from "./xlsx-formula-performance-cases.mjs";

for(const suffix of ["","-again"]) {
  const path="node_modules/.cache/hanabok-xlsx-911"+suffix+"-excel.json";
  const {cases}=JSON.parse(await readFile(path,"utf8"));
  const [sum,count,total,last,...array]=expected(20000,suffix?5:1);
  assert.deepEqual(cases.map(c=>c.value),[sum,count,total,...array,last]);
  assert.equal(cases[2].formula,suffix?"=G1+C1":"=B1+C1");
  assert.equal(cases[7].formula,"=Stage31!A1+1");
  console.log(path,"8/8");
}
