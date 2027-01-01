import {readFile} from "node:fs/promises";
import {samples} from "./xlsx-number-format-cases.mjs";
import assert from "node:assert/strict";

for (const suffix of ["","-again"]) {
  const path="node_modules/.cache/hanabok-xlsx-971"+suffix+"-excel.json";
  const {cases}=JSON.parse(await readFile(path,"utf8"));
  assert.deepEqual(cases.map(c=>c.value),[...samples.map(s=>s[1]),suffix?30:20,42]);
  const shown=cases.map(c=>c.text);
  assert.deepEqual(shown.slice(0,8),["(1,234.50)","-1,234.50","","ID & < ABC","12.34","1.23E+04","1 4/8","125.00"]);
  assert.equal(shown[8],"January 1, 2024");
  assert.equal(shown[9],"36:00:00");
  assert.equal(shown[10],"75.00");
  assert.match(shown[11],/2024년 1월 1일 월요일/);
  assert.match(shown[12],/2024年1月1日 月曜日/);
  assert.equal(shown[13],suffix?"30.00":"20.00");
  assert.equal(shown[14],"42.00 kg");
  assert.match(cases[1].code,/\[(?:Red|빨강)\]/i);
  assert.match(cases[7].code,/\[(?:Blue|파랑)\].*\[>=100\].*\[(?:Red|빨강)\]\[<100\]/i);
  assert.equal(cases[13].formula,"=B1*2");
  console.log(path,"15/15");
}
