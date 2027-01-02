import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";

for (const [suffix,total] of [["",28],["-again",38]]) {
  const report=JSON.parse(await readFile("node_modules/.cache/hanabok-xlsx-831"+suffix+"-excel.json","utf8"));
  assert.equal(report.formula,"=SUM(A1:A7)");
  assert.equal(report.total,total);
  const expected=[
    [1,1,16.5,14],[2,2,0,0],[3,3,30,20],[4,4,30,20],[5,5,0,0],
    [6,6,36,21],[7,7,16.5,14],[8,8,18,15],[1048576,16384,18,15]
  ];
  assert.equal(report.cases.length,expected.length);
  // Excel returns physical widths in points. Calibrate against unchanged A.
  const unit=report.cases[0].width/14;
  assert.ok(unit>0);
  for (const [i,[row,col,height,width]] of expected.entries()) {
    const c=report.cases[i];
    assert.deepEqual([c.row,c.col,c.rowHidden,c.colHidden],[row,col,height===0,width===0]);
    assert.equal(c.height,height);
    assert.ok(Math.abs(c.width-width*unit)<0.8,"column "+col+" width "+c.width);
    if (col>=2 && col<=5) assert.equal(c.format,"0.00");
    else assert.match(c.format,/^(G\/표준|General)$/);
  }
  console.log("Excel "+report.version+"."+report.build+" "+suffix+" 9/9, SUM="+total);
}
