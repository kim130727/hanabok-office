import {readFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {multiline} from "./xlsx-formula-editor-cases.mjs";

for(const suffix of ["","-again"]) {
  const path="node_modules/.cache/hanabok-xlsx-931"+suffix+"-excel.json";
  const {cases}=JSON.parse(await readFile(path,"utf8"));
  assert.deepEqual(cases.map(c=>c.value),[10,20,suffix?56:46,30,"#DIV/0!","#DIV/0!",12]);
  assert.equal(cases[2].formula.replaceAll("\r",""),multiline);
  assert.equal(cases[6].formula,"=SUM(A1,2)");
  console.log(path,"7/7");
}
