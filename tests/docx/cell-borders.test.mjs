import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";
const {blank,edges,segments,borderPlan,validate,winner}=await importTsModule("src/adapters/office/docxBorders.ts");
const line=(style="single",pt="1",color="auto")=>({style,pt,color,theme:""});
const cell=(key,column,span=1)=>({key,column,span});
const rows=[
  {cells:[cell("0.0",0),cell("0.1",1),cell("0.2",2)]},
  {cells:[cell("0.0",0),cell("1.1",1,2)]},
  {cells:[cell("2.0",0,3)]}
];
const table={rows,gap:0},p={row:1,cell:0};
test("DOCX-421~426 세로 병합의 외곽과 대각선만 지정",()=>{
  const all=Object.fromEntries(edges.map(k=>[k,line()]));
  const plan=borderPlan(table,p,all,false);
  assert.deepEqual(plan.map(({face:f})=>f.row+"."+f.side),
    ["0.top","1.bottom","0.left","1.left","0.right","1.right","0.tl2br","0.tr2bl"]);
  assert.equal(borderPlan(table,p,{tr2bl:blank},true).length,1);
  assert.throws(()=>borderPlan(table,{row:3,cell:0},all,false));
});
test("DOCX-427~429 선 굵기, 종류, 테마색과 RGB 유효성",()=>{
  for (const pt of ["0.25","0.375","12"]) validate(line("double",pt));
  for (const pt of ["","0","1.1","12.125"]) assert.throws(()=>validate(line("dotted",pt)));
  assert.throws(()=>validate(line("bad")));
  assert.throws(()=>validate(line("double","1","#123456")));
  for (const theme of ["accent1","accent6"]) validate({...line(),theme,color:"FFA0A0"});
  assert.throws(()=>validate({...line(),theme:"accent7"}));
});
test("DOCX-430 굵기와 형태별 가중치, 동점, 밝기, 선 없음",()=>{
  for (const [a,b] of [
    [line("double"),line("single","2")],[line("single","3"),line("double")],
    [line("single","0.25"),line("dashed","12")],[line("dotted"),line("dashed","12")],
    [line("single","1","0000FF"),line("single","1","00FF00")],
    [line("single","1","FF0000"),line("single","1","0000FF")],
    [blank,line("double")],[line(),line("none")]
  ]) {
    assert.equal(winner(a,b),a);
    assert.equal(winner(b,a),a);
  }
  const first=line();
  assert.equal(winner(first,line()),first);
});
test("DOCX-430 넓은 변은 구간별로 맞추고 일부만 겹치는 병합 셀은 보호",()=>{
  const point={row:1,cell:1};
  assert.deepEqual(segments(table,point,"top").map(s=>s.other.cell),[1,2]);
  assert.equal(borderPlan(table,point,{top:line()},true).length,3);
  assert.throws(()=>borderPlan(table,point,{bottom:line()},true),/병합/);
  assert.equal(borderPlan(table,point,{bottom:line()},false).length,1);
  assert.equal(borderPlan({...table,gap:10},point,{bottom:line()},true).length,1);
  assert.equal(borderPlan({...table,rows:[{...rows[0],gap:15},...rows.slice(1)]},point,{top:line()},true).length,1);
});
