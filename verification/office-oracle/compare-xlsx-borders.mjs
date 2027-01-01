import {readFile} from "node:fs/promises";
import assert from "node:assert/strict";

for (const suffix of ["","-again"]) {
  const path="node_modules/.cache/hanabok-xlsx-951"+suffix+"-excel.json";
  const {cases}=JSON.parse(await readFile(path,"utf8"));
  assert.deepEqual(cases.map(c=>c.value),["Growth","Water","Original",suffix?35:30,"Archive"]);
  const [a,b,c,,archive]=cases;
  const [down,up,left,top,bottom,right]=a.lines;
  assert.equal(left.style,-4119);
  assert.equal(left.color,0x405612);
  assert.equal(top.style,1);
  assert.equal(top.weight,4);
  assert.equal(top.theme,5);
  assert.equal(bottom.style,-4118);
  assert.equal(right.weight,2);
  assert.equal(right.style,1);
  assert.equal(down.style,1);
  assert.equal(down.color,left.color);
  assert.equal(up.style,-4142);
  assert.equal(c.lines[1].style,1);
  assert.equal(c.lines[1].theme,6);
  assert.equal(c.lines[0].style,-4142);
  assert.equal(a.orientation,-45);
  assert.equal(a.vertical,-4108);
  assert.equal(c.orientation,-4166);
  assert.equal(c.vertical,-4160);
  assert.ok(a.wrap && c.wrap);
  assert.equal(b.orientation,-4128);
  assert.equal(archive.orientation,b.orientation);
  assert.ok(archive.lines.every(l=>l.style===-4142));
  console.log(path,"5/5");
}
