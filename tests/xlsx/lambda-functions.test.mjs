import {test} from "node:test";
import assert from "node:assert/strict";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {mathWorkbook} from "../../verification/office-oracle/xlsx-integer-cases.mjs";
import {lambdaWorkbook,baseline,cases} from "../../verification/office-oracle/xlsx-lambda-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {lambdaFunctions,mathPlan,insertMath,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>lambdaFunctions.find(e=>e.name===name);
const plan=(name,args,address="G1")=>mathPlan(entry(name),args,address);

test("XLSX-511~520 명령 ID와 입력·출력 차원",()=>{
  assert.equal(lambdaFunctions.length,10);
  lambdaFunctions.forEach((e,i)=>{
    assert.equal(e.id,"xlsx."+(511+i));
    assert.ok(plan(e.name,e.example).formula.includes(e.name+"("));
  });
  assert.equal(plan("HSTACK","a1:b3,$C$2,D1:E2","Z1").range,"Z1:AD3");
  assert.equal(plan("MAP","a1:b2, lambda( x , x * x )").formula,"MAP(A1:B2,LAMBDA(x,x*x))");
  assert.equal(plan("SCAN","0,A1:B3,LAMBDA(a,b,a+b)").range,"G1:H3");
  assert.equal(plan("REDUCE","1,A1:B3,LAMBDA(a,b,a*b)").range,"G1");
  assert.equal(plan("BYROW","A1:B3,LAMBDA(x,SUM(x))").range,"G1:G3");
  assert.equal(plan("BYCOL","A1:B3,LAMBDA(x,MAX(x))").range,"G1:H1");
  assert.equal(plan("MAKEARRAY","4,2,LAMBDA(i,j,IF(i>j,MOD(i,j),-1))").range,"G1:H4");
  assert.equal(plan("LET","x,A1,IF(x>2,x,0),ROUND(x/3,1)").formula,"LET(x,A1,LET(x,IF(x>2,x,0),ROUND(x/3,1))+x)");
  assert.equal(plan("ISOMITTED","A1").formula,plan("ISOMITTED","A1,").formula);
});

test("XLSX-511~520 잘못된 차원, 인수 개수, 외부 참조, 임의 호출과 순환 방지",()=>{
  for (const [name,args] of [
    ["HSTACK","A1,B1,H1"],["HSTACK",Array(33).fill("B1").join(",")],
    ["MAP","A1:A3,B1:B2,LAMBDA(x,y,x+y)"],["MAP","A1:A2,LAMBDA(x,y,x+y)"],
    ["MAP","A1,B1,LAMBDA(x,X,x*2)"],["MAP","A1:L99,LAMBDA(x,x+1)"],
    ["MAP","A1,LAMBDA(r,r)"],["MAP","A1,LAMBDA(x,C1+x)"],["MAP","A1,LAMBDA(x,x*Sheet!B1)"],
    ["MAP","A1,LAMBDA(x,INDIRECT(x))"],["MAP","A1,LAMBDA(x,IF(x,1))"],
    ["MAP","A1,LAMBDA(x,1.2.3)"],["MAP","A1,LAMBDA(x,x+(1)"],
    ["MAP","A1,LAMBDA(x,"+"ABS(".repeat(10)+"x"+")".repeat(11)],
    ["MAP",Array(9).fill("A1").join(",")+",LAMBDA(x,x)"],
    ["REDUCE","0,A1:A65,LAMBDA(a,b,a+b)"],["REDUCE","0,A1:A3,LAMBDA(a,a+1)"],
    ["SCAN","G2,A1:A3,LAMBDA(a,b,a+b)"],["SCAN","0,A1:B2,LAMBDA(a,b,b+z)"],
    ["BYROW","A1:B2,LAMBDA(x,x)"],["BYCOL","A1:B2,LAMBDA(x,SUM(y))"],
    ["MAKEARRAY","0,2,LAMBDA(i,j,i+j)"],["MAKEARRAY","33,33,LAMBDA(i,j,i+j)"],
    ["MAKEARRAY","2,2,LAMBDA(i,i)"],["ISOMITTED","A1,G1"],["ISOMITTED","A1,0,1"],
    ["LAMBDA","-1,+"],["LAMBDA","33,*"],["LAMBDA","A1,/"],["LAMBDA","G1,*"],
    ["LET","A1,1,2,3"],["LET","x,1,x+1,y"],["LET","x,G1,x+1,x"]
  ]) assert.throws(()=>plan(name,args),name+" "+args);
  assert.throws(()=>plan("HSTACK","A1,B1","XFD1"),/시트/);
});

test("XLSX-511~520 55개 배열·스칼라 예제 145셀의 값·오류·OOXML 왕복",async()=>{
  const {bytes,before,after}=await lambdaWorkbook();
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const e of lambdaFunctions) assert.ok(xml.includes("_xlfn."+e.name+"("),e.name);
  assert.ok(xml.includes("_xlpm.acc"));
  assert.equal(baseline.samples.length,55);
  assert.equal(cases.length,145);
  for (const [i,c] of cases.entries()) for (const row of [before[i],after[i]]) {
    assert.equal(row.original,c.formula);
    assert.equal(row.formula,c.gallery);
    assert.equal(row.result,c.excel,c.formula);
  }
});

test("XLSX-512~514 기존 셀과 버전 보호, 누적값의 재계산과 저장",async()=>{
  const book=await mathWorkbook();
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    const selection={sheetId,cells:{anchor:{row:0,col:6}}};
    let edits=0;
    const api={readCells:p=>book.readCells(p),applyEdits:p=>{edits++;return book.applyEdits(p);}};
    const insert=dest=>insertMath(api,dest,entry("SCAN"),"0,A1:B3,LAMBDA(a,b,a+b)",false);
    const read=b=>b.readCells({ranges:[{sheetId,range:{kind:"a1",a1:"G1:H3"}}]}).ranges[0].cells.flat().map(c=>c.value.value);
    const stale=await readDestination(api,selection);
    book.editCell(0,2,7,"보호");
    await assert.rejects(insert(stale),/기존 내용|변경/);
    await assert.rejects(insert(await readDestination(api,selection)),/기존 내용/);
    assert.equal(edits,0);
    book.editCell(0,2,7,"");
    await assert.rejects(insert(stale),/변경/);
    await insert(await readDestination(api,selection));
    assert.deepEqual(read(book),[3,4,8,10,15,18]);
    book.editCell(0,0,1,"10");
    assert.deepEqual(read(book),[3,13,17,19,24,27]);
    const reopened=openWorkbook(book.save());
    try {assert.deepEqual(read(reopened),read(book));}
    finally {reopened.dispose();}
  } finally {book.dispose();}
});

test("XLSX-518~520 생략과 빈 셀의 차이, 재귀 상한과 이름 가림 유지",async()=>{
  const book=await mathWorkbook();
  try {
    const {sheets,version}=book.readCells({ranges:[]});
    const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"G1:K1"}};
    const formulas=[["ISOMITTED","A1,"],["ISOMITTED","A1,E1"],["LAMBDA","A1,*"],["LAMBDA","A1,+"],["LET","x,A1,x+1,x*2"]]
      .map(([name,input])=>plan(name,input).formulas[0][0]);
    assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas:[formulas]}]}).ok);
    const read=()=>book.readCells({ranges:[target]}).ranges[0].cells.flat().map(c=>c.value.value);
    assert.deepEqual(read(),[true,false,6,6,11]);
    book.editCell(0,0,0,"33");
    assert.deepEqual(read(),[true,false,"#N/A","#N/A",101]);
    book.editCell(0,0,0,"5");
    assert.deepEqual(read(),[true,false,120,15,17]);
  } finally {book.dispose();}
});
