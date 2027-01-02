import {readFile} from "node:fs/promises";
import {samples} from "./xlsx-format-string-cases.mjs";
import assert from "node:assert/strict";

for (const suffix of ["","-again"]) {
  const path="node_modules/.cache/hanabok-xlsx-981"+suffix+"-excel.json";
  const {cases}=JSON.parse(await readFile(path,"utf8"));
  assert.deepEqual(cases.map(c=>c.value),[...samples.map(s=>s[1]),suffix?30:20,42]);
  const shown=cases.map(c=>c.text);
  assert.deepEqual(shown.slice(0,2),["42%","12 kg & <box>"]);
  assert.match(shown[2],/^7-+$/);
  assert.equal(shown[3].trim(),"42");
  assert.equal(cases[3].code,"0_)");
  assert.deepEqual(shown.slice(4,6),["000042","12.34"]);
  assert.equal(shown[6].trim(),"12.3");
  assert.equal(cases[6].code,"0.???");
  assert.deepEqual(shown.slice(7),["1.25","1.23%%","ID: ABC","18 K","1.5%%","(42)",suffix?"000030":"000020","42.00 kg"]);
  assert.equal(cases[13].formula,"=B1*2");
  console.log(path,"15/15");
}
