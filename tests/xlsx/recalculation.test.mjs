import test from "node:test";
import assert from "node:assert/strict";
import {unzipSync,strFromU8,strToU8,zipSync} from "fflate";
import {calculationBook} from "../../verification/office-oracle/write-xlsx-recalculation.mjs";
import {sourceBytes,options,expected} from "../../verification/office-oracle/xlsx-recalculation-cases.mjs";
import {calculateWorkbook,calculationPolicy,policyError} from "../../src/adapters/office/xlsxCalculation.js";
import {checkOfficeSave} from "../../src/adapters/office/officeSaveGuard.js";

const {source,rebuilt,renamed,first,edited,second}=await calculationBook();
const simple=await sourceBytes(false);
const path=i=>i?"xl/worksheets/sheet"+i+".xml":"xl/workbook.xml";
const xml=(bytes,index=1)=>strFromU8(unzipSync(bytes)[path(index)]);
function patch(data,index,change) {
  const parts=unzipSync(data);
  const before=xml(data,index),after=change(before);
  assert.notEqual(before,after);
  parts[path(index)]=strToU8(after);
  return zipSync(parts);
}
function value(data,cell,index=1) {
  const raw=xml(data,index).split('<c r="'+cell+'"')[1]?.split('</c>')[0].split('<v>')[1]?.split('</v>')[0];
  return raw?.startsWith("#")?raw:Number(raw);
}
const all={...options,iterate:false,mode:"auto",scope:"all"};

test("XLSX-901 자동 모드와 calcPr 부가 속성 유지, 설정 누락 시 생성",async()=>{
  const result=await calculateWorkbook(simple,"Inputs",all);
  assert.equal(calculationPolicy(result).mode,"auto");
  assert.match(xml(result,0),/calcId="191029"/);
  assert.match(xml(result,0),/calcOnSave="1"/);
  assert.equal(value(result,"B1"),20);
  const missing=patch(simple,0,s=>s.replace(/<calcPr[^>]*\/>/,""));
  assert.equal(calculationPolicy(missing).mode,"auto");
  assert.match(xml(await calculateWorkbook(missing,"Inputs",all),0),/<calcPr calcMode="auto"/);
});

test("XLSX-902 데이터 표 앵커·저장값을 보존하며 일반 수식만 갱신",async()=>{
  const tag='<f t="dataTable" ref="H1:H1" r1="A1"/><v>777</v>';
  const fixture=patch(simple,1,s=>s.replace("<f>A1</f><v>999</v>",tag));
  const result=await calculateWorkbook(fixture,"Inputs",options);
  assert.equal(calculationPolicy(result).mode,"autoNoTable");
  assert.ok(xml(result).includes(tag));
  assert.equal(value(result,"B1"),20);
  assert.equal(value(result,"I1"),778);
  assert.match(xml(await calculateWorkbook(fixture,"Inputs",all),0),/fullCalcOnLoad="1"/);
});

test("XLSX-903 현재 시트 계산은 다른 시트의 저장값으로 계산하고 원본 XML을 유지",async()=>{
  const current=await calculateWorkbook(simple,"Summary",{...options,scope:"sheet"});
  assert.equal(xml(current,1),xml(simple,1));
  assert.equal(xml(current,0),xml(simple,0));
  assert.equal(value(current,"A1",2),1998);
  assert.equal(value(current,"B1",2),1000);
  assert.equal(value(await calculateWorkbook(current,"Summary",all),"A1",2),219);
  await assert.rejects(calculateWorkbook(simple,"Missing",{...all,scope:"sheet"}),/현재 시트/);
});

test("XLSX-904 잘못된 캐시와 누락된 캐시를 다시 계산하고 원본 유지",async()=>{
  const missing=patch(simple,1,s=>s.replace("<f>A1*2</f><v>999</v>","<f>A1*2</f>"));
  const fresh=await calculateWorkbook(missing,"Inputs",options);
  assert.equal(value(fresh,"B1"),20);
  assert.equal(value(fresh,"E1"),81);
  assert.equal(value(source,"E1"),999);
  assert.equal(value(rebuilt,"A1",2),219);
});

test("XLSX-905 이름 참조 변경 시 직접 참조와 타 시트 종속값 갱신",()=>{
  assert.deepEqual([rebuilt,renamed].map(data=>value(data,"F1")),[20,10]);
  assert.deepEqual([rebuilt,renamed].map(data=>value(data,"B1",2)),[21,11]);
});
test("XLSX-906 이름 삭제 후 #NAME? 전달과 IFERROR",()=>{
  assert.equal(value(renamed,"G1"),8);
  assert.equal(value(first,"G1"),"#NAME?");
  assert.equal(value(first,"C1",2),0);
});
test("XLSX-907 셀 변경 시 타 시트까지 자동 갱신",()=>{
  assert.equal(value(first,"A1",2),219);
  assert.equal(value(edited,"A1",2),309);
  assert.equal(value(edited,"B1",2),15);
});
test("XLSX-908 128단계 의존성 자동 계산",()=>{
  assert.equal(value(first,"J128"),138);
  assert.equal(value(edited,"J128"),148);
  assert.equal(value(second,"J128"),148);
});
test("XLSX-909 분기 후 합류한 수식의 값과 재저장 결과 일치",()=>{
  for(const [bytes,a,p] of [[first,10,5],[second,20,7]]) {
    assert.equal(checkOfficeSave(source,bytes,"xlsx"),null);
    const results=expected(a,p);
    for(const [index,list] of ["B1 C1 D1 E1 F1 G1 H1 I1 J128","A1 B1 C1 D1"].entries()) {
      for(const [i,address] of list.split(" ").entries()){
        const actual=value(bytes,address,index+1),target=results[index][i];
        if(typeof target==="string") assert.equal(actual,target);
        else assert.ok(Math.abs(actual-target)<0.00001,address);
      }
    }
  }
});
test("XLSX-910 순환 참조 수렴과 수식 원문 보존, 발산 시 변경 거부",async()=>{
  const {scope,...policy}=options;
  assert.deepEqual(calculationPolicy(second),policy);
  assert.ok(xml(second).includes("<f>(H1+A1)/2</f>"));
  assert.ok(Math.abs(value(second,"H1")-20)<0.000001);
  await assert.rejects(calculateWorkbook(source,"Inputs",all),/순환/);
  const volatile=patch(source,1,s=>s.replace("(H1+A1)/2","H1+RAND()"));
  await assert.rejects(calculateWorkbook(volatile,"Inputs",options),/산술식/);
  const divergent=patch(source,1,s=>s.replace("(H1+A1)/2","H1+1"));
  await assert.rejects(calculateWorkbook(divergent,"Inputs",{...options,count:4}),/수렴/);
  for (const invalid of [{count:0},{count:201},{delta:0},{delta:NaN},{count:1.1},{mode:"invalid"}])
    assert.ok(policyError({...options,...invalid}));
});
