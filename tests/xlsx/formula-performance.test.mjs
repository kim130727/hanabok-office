import test from "node:test";
import assert from "node:assert/strict";
import {unzipSync,strFromU8,strToU8,zipSync} from "fflate";
import {openWorkbook} from "@betteroffice/xlsx";
import {exercise,expected,snapshot,request,context} from "../../verification/office-oracle/xlsx-formula-performance-cases.mjs";
import {calculateWorkbook} from "../../src/adapters/office/xlsxCalculation.js";
import {runCalculation} from "../../src/adapters/office/xlsxCalculationJob.js";
import {checkOfficeSave} from "../../src/adapters/office/officeSaveGuard.js";

const rows=1000;
const sample=await exercise(rows);
const sheet="xl/worksheets/sheet1.xml";
const xml=bytes=>strFromU8(unzipSync(bytes)[sheet]);
const {source,first,second,initial,errors,edited,progress}=sample;

test("XLSX-911 SUM 5만 셀 범위와 오류 전파",()=>{
  assert.equal(initial[0],expected(rows)[0]);
  assert.equal(errors[0],"#DIV/0!");
  assert.equal(edited[0],expected(rows,5)[0]);
});
test("XLSX-912 COUNTIF 5만 셀 범위에서 빈 셀과 오류 제외",()=>{
  assert.equal(initial[1],rows);
  assert.equal(errors[1],rows-1);
  assert.equal(edited[1],rows);
});
test("XLSX-913 32개 시트 의존성, 오류와 복구가 마지막 시트까지 전달",()=>{
  assert.equal(initial[3],expected(rows)[3]);
  assert.equal(errors[3],"#DIV/0!");
  assert.equal(edited[3],expected(rows,5)[3]);
});
test("XLSX-914 영향 없는 편집은 결과 보존",()=>{
  assert.deepEqual(sample.unrelated,initial);
  assert.ok(xml(second).includes('r="J1"><v>42</v>'));
});
test("XLSX-915 이동한 수식의 참조 갱신과 재열기",()=>{
  assert.ok(sample.moved);
  assert.ok(xml(second).includes("<f>G1+C1</f>"));
  assert.equal(checkOfficeSave(first,second,"xlsx"),null);
  const reopened=openWorkbook(second);
  try {
    assert.deepEqual(snapshot(reopened,true),expected(rows,5));
    reopened.editCell(0,0,1,"999");
    assert.deepEqual(snapshot(reopened,true),edited);
    reopened.editCell(0,0,0,"8");
    assert.deepEqual(snapshot(reopened,true),expected(rows,8));
  } finally {reopened.dispose();}
});
test("XLSX-916 고정 배열 캐시와 스타일 보존, 불완전한 배열 거부",async()=>{
  assert.deepEqual(initial.slice(4),[1,2,3,6]);
  assert.deepEqual(edited.slice(4),[5,6,7,18]);
  assert.match(xml(first),/<c r="E2" s="1"><v>2<\/v>/);
  assert.ok(xml(first).includes('t="array" ref="E1:E3"'));
  assert.equal(xml(await calculateWorkbook(first,"Inputs",request)),xml(first));
  for (const change of [s=>s.replace("E1:E3","E1:E4"),s=>s.replace(/<c r="E2".*?<\/c>/,""),
    s=>s.replace("<v>92</v>","<f>A2</f><v>92</v>")]) {
    const parts=unzipSync(source);
    parts[sheet]=strToU8(change(xml(source)));
    await assert.rejects(calculateWorkbook(zipSync(parts),"Inputs",request),/배열/);
  }
});
test("XLSX-917 고정 시각과 난수 시드 재현, 변경 시 종속 수식 갱신",()=>{
  const book=openWorkbook(first,{calculation:context});
  const values=b=>{
    const data=xml(b.save());
    return ["RAND()","NOW()","H1*2","I1+1"].map(f=>Number(data.split("<f>"+f+"</f><v>")[1]?.split("</v>")[0]));
  };
  try {
    for (const [col,f] of [[7,"=RAND()"],[8,"=NOW()"],[10,"=H1*2"],[11,"=I1+1"]]) book.editCell(0,0,col,f);
    book.recalculate();
    const original=values(book);
    assert.ok(original[0]>=0 && original[0]<1);
    assert.deepEqual(original.slice(1),[46000,original[0]*2,46001]);
    const copy=openWorkbook(book.save(),{calculation:context});
    try {copy.recalculate();assert.deepEqual(values(copy),original);} finally {copy.dispose();}
    book.setCalculationContext({nowSerial:46001,randSeed:18});
    book.recalculate();
    const next=values(book);
    assert.notEqual(next[0],original[0]);
    assert.deepEqual(next.slice(1),[46001,next[0]*2,46002]);
  } finally {book.dispose();}
});

function start(onInput,controller=new AbortController()) {
  const workers=[],updates=[];
  const promise=runCalculation(source,"Inputs",request,controller.signal,p=>updates.push(p),()=>{
    const worker={
      postMessage(data) {queueMicrotask(()=>onInput(worker,data,workers.length));},
      terminate(){this.stopped=true;},
      send(data){this.onmessage({data});}
    };
    workers.push(worker);
    return worker;
  });
  return {promise,workers,updates};
}
test("XLSX-918 진행 중 중지, 늦은 결과 무시, 시작 전 취소",async()=>{
  const controller=new AbortController();
  const {promise,workers,updates}=start(worker=>{
    const late=worker.onmessage;
    worker.send({type:"progress",update:progress[0]});
    controller.abort();
    late({data:{type:"result",bytes:first}});
  },controller);
  await assert.rejects(promise,{name:"AbortError"});
  assert.equal(workers.length,1);
  assert.ok(workers[0].stopped);
  assert.deepEqual(updates,[progress[0]]);
  const cancelled=start(assert.fail,controller);
  await assert.rejects(cancelled.promise,{name:"AbortError"});
  assert.equal(cancelled.workers.length,0);
});
test("XLSX-919 원본으로 한 번만 재시작, 계산 입력 오류 재시도 금지",async()=>{
  const {promise,workers,updates}=start((worker,data,n)=>{
    assert.equal(data.bytes,source);
    if (n===1) worker.onerror({preventDefault(){}});
    else worker.send({type:"result",bytes:first});
  });
  assert.equal(await promise,first);
  assert.equal(workers.length,2);
  assert.ok(workers.every(w=>w.stopped));
  assert.equal(updates[0].label,"계산 작업 다시 시작");
  const failed=start(w=>w.onmessageerror());
  await assert.rejects(failed.promise,/복구/);
  assert.equal(failed.workers.length,2);
  assert.ok(failed.workers.every(w=>w.stopped));
  const invalid=start(w=>w.send({type:"invalid",message:"수렴 실패"}));
  await assert.rejects(invalid.promise,/수렴/);
  assert.equal(invalid.workers.length,1);
});
test("XLSX-920 계산 단계별 진행 표시",()=>{
  assert.deepEqual(progress[0],{label:"시트 확인",done:0,total:32});
  assert.deepEqual(progress[32],{label:"수식 계산"});
  assert.deepEqual(progress.slice(33,-1),Array.from({length:32},(_,i)=>({label:"계산값 반영",done:i+1,total:32})));
  assert.deepEqual(progress.at(-1),{label:"통합 문서 압축"});
});
