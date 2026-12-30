import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";
const {encodeSize,emptySize,sizePlan,gridPosition,sizeEdited}=await importTsModule("src/adapters/office/docxCellSize.ts");
const metric=(type,value="")=>({type,value});
const table={page:9000,preferred:8000,gap:0,indent:0,rows:[{reserved:0,cells:[
  {key:"0.0",width:metric("pct","50")},{key:"0.1",width:metric("auto")}
]}]};
const plan=(patch,t=table)=>sizePlan(t,{...emptySize,...patch});

test("DOCX-401~404 격자 범위, 백분율과 고정·자동 폭",()=>{
  assert.equal(gridPosition(1,2,3),3);
  for (const span of [0,1.5,3]) assert.throws(()=>gridPosition(1,span,3));
  assert.equal(encodeSize(metric("pct","33.34")),1667);
  assert.equal(encodeSize(metric("dxa","85.05")),1701);
  assert.equal(encodeSize(metric("auto")),0);
  for(const v of ["","-1","0","100.02","0.01"]) assert.throws(()=>encodeSize(metric("pct",v)));
  assert.throws(()=>encodeSize(metric("dxa","1.02")));
});
test("DOCX-405 원본 폭 합산과 초과 정책",()=>{
  const cells={"0.1":metric("dxa","200.05")};
  assert.throws(()=>plan({cells}),/1행/);
  assert.throws(()=>plan({cells,policy:"fixed"}));
  assert.deepEqual(plan({cells,policy:"autofit"}).overflow,[1]);
  assert.deepEqual(plan({cells:{"0.1":metric("dxa","200")}}).overflow,[]);
  assert.throws(()=>plan({cells,policy:"invalid"}));
});
test("DOCX-406~408 행 높이 모드와 잘못된 수치",()=>{
  assert.equal(encodeSize(metric("auto"),true),0);
  for (const mode of ["atLeast","exact"]) {
    assert.equal(encodeSize(metric(mode,"14.05"),true),281);
    assert.throws(()=>plan({rows:{0:metric(mode,"0")}}));
    assert.throws(()=>plan({rows:{0:metric(mode,"1584.05")}}));
  }
  assert.throws(()=>encodeSize(metric("pct","10"),true));
});
test("DOCX-409~410 셀 간격, 들여쓰기, 행의 별도 간격 우선",()=>{
  assert.equal(sizeEdited(emptySize),false);
  assert.equal(sizeEdited({...emptySize,gap:"0"}),true);
  assert.equal(plan({indent:"55"}).limit,7900);
  assert.throws(()=>plan({indent:"450"}));
  assert.throws(()=>plan({gap:"70"}));
  assert.deepEqual(plan({gap:"70"},{...table,rows:[{...table.rows[0],gap:10}]}).overflow,[]);
  assert.throws(()=>plan({gap:"150",policy:"autofit"}));
});

test("DOCX-405 기존 초과 행의 높이만 편집할 때 폭은 유지",()=>{
  const wide={...table,rows:[{...table.rows[0],cells:[{key:"0.0",width:metric("dxa","480")}]}]};
  assert.deepEqual(plan({rows:{0:metric("atLeast","12")}},wide).overflow,[]);
  assert.throws(()=>plan({policy:"fixed"},wide));
  assert.deepEqual(plan({cells:{"0.0":metric("auto")}},wide).overflow,[]);
});
