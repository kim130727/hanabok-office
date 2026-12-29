import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";
const {address,position,sortedRows,expression,calculate}=await importTsModule("src/adapters/office/docxTableData.ts");
const rows=values=>values.map(row=>row.map(text=>typeof text==="string"?{text}:text));
const key=(column,kind="text",desc=false)=>({column,kind,desc});
const formula=code=>({text:"9999",formula:code});

test("DOCX-451~452 한글과 숫자, 음수, 빈 칸, 동점 순서",()=>{
  const data=rows([["나","10"],["가","-5.75"],["가","1,000"],["다",""]]);
  const order=k=>sortedRows(data,{start:0,end:3,keys:[k]});
  assert.deepEqual(order(key(0)),[1,2,0,3]);
  assert.deepEqual(order(key(1,"number")),[1,0,2,3]);
  assert.deepEqual(order(key(1,"number",true)),[2,0,1,3]);
  data[2][1].text="1,00";
  assert.throws(()=>order(key(1,"number")),/B3/);
});
test("DOCX-453 달력의 실제 날짜, 윤년과 잘못된 입력",()=>{
  const data=rows([["2025년 1월 3일"],["2024. 2. 29."],["2024-12-10"],["2024/2/1"]]);
  const sort=()=>sortedRows(data,{start:0,end:3,keys:[key(0,"date")]});
  assert.deepEqual(sort(),[3,1,2,0]);
  data[1][0].text="2023-02-29";
  assert.throws(sort,/A2/);
});
test("DOCX-454~455 머리글과 마지막 합계를 제외한 세 열 정렬",()=>{
  const data=rows([["헤더"],["가","3","2026-01-01"],["가","3","2025-01-01"],["가","9","2025-02-01"],["나","4","2024-02-01"],["합계"]]);
  const d={start:1,end:4,keys:[key(0),key(1,"number",true),key(2,"date")]};
  assert.deepEqual(sortedRows(data,d),[3,2,1,4]);
  for(const keys of [[],[key(0),key(0)],[...d.keys,key(3)]]) assert.throws(()=>sortedRows(data,{...d,keys}));
  assert.throws(()=>sortedRows(data,{...d,start:4}));
});
test("DOCX-456~457 사각형과 방향 수식에서 빈 셀과 문자 제외",()=>{
  const data=rows([["단가","0.1",formula("= SUM ( BELOW )")],["1,000","0.2","-10"],[formula("=AVERAGE(A1:B2)"),formula("=sum(above)"),"20"]]);
  const result=calculate(data);
  assert.equal(result.get("A3"),Number((1000.3/3).toPrecision(15)).toString());
  assert.equal(result.get("B3"),"0.3");
  assert.equal(result.get("C1"),"10");
  assert.equal(calculate(rows([[formula("=SUM(RIGHT)"),"0","2"]])).get("A1"),"2");
  assert.equal(calculate(rows([["0","2",formula("=AVERAGE(LEFT)")]])).get("C1"),"1");
  assert.equal(calculate(rows([["1234567890123456",formula("=SUM(LEFT)")]])).get("B1"),"1234567890123456");
  assert.equal(address(11,26),"AA12");
  assert.deepEqual(position(" aa1 ",[Array(27).fill({text:""})]),{row:0,col:26});
});
test("DOCX-458 수식 의존 순서와 순환 참조, 범위 및 지원하지 않는 필드 차단",()=>{
  const data=rows([[formula("=SUM(B1:C1)"),formula("=AVERAGE(C1:C2)"),"3"],["","","7"]]);
  assert.equal(calculate(data).get("A1"),"8");
  data[0][1]=formula("=SUM(A1)");
  assert.throws(()=>calculate(data),/순환/);
  for (const arg of ["A5","B1:A1","ABOVE","B1"]) assert.throws(()=>calculate(rows([[formula("=SUM("+arg+")"),""]])));
  assert.throws(()=>calculate(rows([[formula("=SUM(B1)"),{text:"3",blocked:true}]])),/필드/);
  for (const s of ["=CMD(A1)","=SUM(A1)+1","=SUM(A0)","=SUM(A1:Z)"]) assert.throws(()=>expression(s));
});
test("DOCX-459 병합 행의 정렬과 병합 범위의 합계 제한",()=>{
  const data=rows([["나"],["가"],[{text:"3",merged:true}]]);
  const d={start:0,end:2,keys:[key(0)]};
  assert.throws(()=>sortedRows(data,d),/3행/);
  assert.deepEqual(sortedRows(data,{...d,end:1}),[1,0]);
  data[0][0]=formula("=SUM(BELOW)");
  assert.throws(()=>calculate(data),/A3/);
});
