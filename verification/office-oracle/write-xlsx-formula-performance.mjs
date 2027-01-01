import {mkdir,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
import {exercise,expected} from "./xlsx-formula-performance-cases.mjs";

const rows=20000;
const {first,second,initial,unrelated,moved,edited,timings}=await exercise(rows);
console.log({rows,timings,initial,edited});
assert.deepEqual(initial,expected(rows));
assert.deepEqual(unrelated,initial);
assert.ok(moved);
assert.deepEqual(edited,expected(rows,5));
await mkdir("node_modules/.cache",{recursive:true});
const prefix="node_modules/.cache/hanabok-xlsx-911";
await writeFile(prefix+".xlsx",first);
await writeFile(prefix+"-again.xlsx",second);
