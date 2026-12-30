import {test} from "node:test";
import assert from "node:assert/strict";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {transformWorkbook,cases} from "../../verification/office-oracle/xlsx-transform-cases.mjs";
import {complexBook} from "../../verification/office-oracle/xlsx-complex-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {transformFunctions,mathPlan,insertMath,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>transformFunctions.find(e=>e.name===name);
const plan=(name,args,address="G1")=>mathPlan(entry(name),args,address);
const formula=(name,args)=>plan(name,args).formula;

test("XLSX-691~700 함수 ID, 허수 단위와 지수",()=>{
  assert.equal(transformFunctions.length,10);
  for (const [i,e] of transformFunctions.entries()) {
    assert.equal(e.id,"xlsx."+(691+i));
    const p=plan(e.name,e.example);
    assert.ok(p.formula.includes(e.name+"("));
    assert.equal(p.range,"G1");
    assert.deepEqual(p.formulas,[[p.formula]]);
  }
  assert.equal(formula("IMPOWER",'"3+4j", $b$3'),'IMPOWER("3+4j",$B$3)');
  assert.equal(formula("IMSQRT",'"3 + 4i"'),'IMSQRT("3+4i")');
  assert.equal(formula("IMPOWER",'"1+i", -0.5'),'IMPOWER("1+i",-0.5)');
});

test("XLSX-691~700 잘못된 인수, 범위와 순환 참조 차단",()=>{
  for (const e of transformFunctions) {
    const args=e.example.split(",");
    assert.throws(()=>plan(e.name,args.slice(0,e.required-1).join(",")));
    assert.throws(()=>plan(e.name,Array(e.max+1).fill("0").join(",")));
    for (const bad of ["Other!A1","$G$1","XFE1","SUM(A1)","A1:XFD1048576","1E999","1234567890123456",
      '"a"&A5','"m","s")','""+1','"a','"'+"a".repeat(256)+'"'])
      assert.throws(()=>plan(e.name,[bad,...args.slice(1)].join(",")),e.name+" "+bad);
  }
  for (const [name,args] of [
    ["IMPOWER","A1,G1"],["IMPOWER","A1,B1:B3"],["IMPOWER","1,1E999"],
    ["IMLOG10","3+4i"],["IMCOS","A1:A2"],["IMSINH","A1,"],["IMPOWER","2,=1"]
  ]) assert.throws(()=>plan(name,args),name+" "+args);
});

function components(text) {
  if (typeof text!=="string"||!text||text.startsWith("#")) throw Error("Expected complex text: "+text);
  const unit=text.match(/[ij]$/)?.[0];
  if (!unit) return [Number(text),0,""];
  const body=text.slice(0,-1);
  const split=body.search(/(?<!^|[Ee])[+-]/);
  const im=split<0?body:body.slice(split);
  return [split<0?0:Number(body.slice(0,split)),Number(/^[+-]?$/.test(im)?im+"1":im),unit];
}
function withinPrecision(actual,expected) {
  const [a,b,u]=components(actual),[x,y,v]=components(expected);
  if (u!==v||![a,b,x,y].every(Number.isFinite)) return false;
  const scale=Math.max(Math.abs(x),Math.abs(y));
  return Math.max(Math.abs(a-x),Math.abs(b-y))<=Math.max(1e-15,scale*1e-12);
}

test("XLSX-691~700 한국어 Excel 실측 2884건과 수식 저장 및 재열기",async()=>{
  const {bytes,before,after}=await transformWorkbook();
  assert.equal(cases.length,2884);
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const {name} of transformFunctions) assert.ok(xml.includes(name+"("),name);
  for (const [i,c] of cases.entries()) for (const row of [before[i],after[i]]) {
    assert.equal(row.original,c.formula);
    assert.equal(row.formula,c.gallery);
    assert.equal(row.result,c.wasm??c.excel,c.formula);
    if (c.wasm!==undefined) {
      assert.notEqual(c.wasm,c.excel,c.formula);
      assert.ok(withinPrecision(c.wasm,c.excel),c.formula);
    }
  }
});

async function withResults(inputs,check) {
  const book=await complexBook();
  try {
    const {sheets,version}=book.readCells({ranges:[]});
    const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"G1:G"+inputs.length}};
    const formulas=inputs.map(([name,args],i)=>[plan(name,args,"G"+(i+1)).formula]);
    assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas}]}).ok);
    const read=()=>book.readCells({ranges:[target]}).ranges[0].cells.map(([c])=>c.value.value);
    await check(book,read);
  } finally {book.dispose();}
}

test("XLSX-691~694 지수와 로그의 0, 음수 및 빈 문자열",async()=>{
  await withResults(["IMEXP","IMLN","IMLOG10","IMLOG2"].map(n=>[n,"E7"]),(book,read)=>{
    assert.deepEqual(read(),["1","#NUM!","#NUM!","#NUM!"]);
    book.editCell(0,6,4,"1");
    assert.deepEqual(read(),["2.71828182845905","0","0","0"]);
    book.editCell(0,6,4,"-1");
    assert.equal(read()[1],"3.14159265358979i");
    book.editCell(0,6,4,'=""');
    assert.deepEqual(read(),Array(4).fill("#NUM!"));
  });
});

test("XLSX-695~696 실수 지수와 제곱근, j 단위 재계산",async()=>{
  await withResults([["IMPOWER","C5,B2"],["IMSQRT","C5"]],(book,read)=>{
    assert.deepEqual(read(),["-7+24j","2+j"]);
    book.editCell(0,1,1,"0.5");
    assert.deepEqual(read(),["2+j","2+j"]);
    book.editCell(0,4,2,"0");
    book.editCell(0,1,1,"0");
    assert.deepEqual(read(),["#NUM!","0"]);
  });
});

test("XLSX-697~700 허수축과 원점에서 삼각함수 결과 보존",async()=>{
  await withResults(["IMSIN","IMCOS","IMTAN","IMSINH"].map(n=>[n,"D5"]),(book,read)=>{
    assert.deepEqual(read(),["1.1752011936438i","1.54308063481524","0.761594155955765i","0.841470984807897i"]);
    book.editCell(0,4,3,"0");
    assert.deepEqual(read(),["0","1","0","0"]);
  });
});

test("XLSX-691~700 셀 참조도 지수 범위를 벗어나면 Excel 오류와 0을 유지",async()=>{
  await withResults(["IMEXP","IMSINH","IMSIN","IMCOS"].map(n=>[n,"A5"]),(book,read)=>{
    book.editCell(0,4,0,"710");
    assert.deepEqual(read().slice(0,2),["#NUM!","#NUM!"]);
    book.editCell(0,4,0,"-710");
    assert.deepEqual(read().slice(0,2),["0","#NUM!"]);
    book.editCell(0,4,0,"-709j");
    assert.deepEqual(read().slice(2),["#NUM!","#NUM!"]);
    book.editCell(0,4,0,"0");
    assert.deepEqual(read(),["1","0","0","1"]);
  });
});

test("XLSX-691~700 기존 내용 보호, 복소수 참조와 재열기",async()=>{
  const book=await complexBook();
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    const selection={sheetId,cells:{anchor:{row:0,col:2}}};
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    const insert=(dest,replace)=>insertMath(api,dest,entry("IMSQRT"),"A5",replace);
    const dest=()=>readDestination(api,selection);
    const stale=await dest();
    await assert.rejects(insert(stale,false),/확인/);
    book.editCell(0,4,0,"3+4j");
    await assert.rejects(insert(stale,true),/변경/);
    await insert(await dest(),true);
    assert.equal((await dest()).cell.value.value,"2+j");
    const reopened=openWorkbook(book.save());
    try {
      reopened.editCell(0,4,0,"3 - 4i");
      const result=await readDestination({readCells:p=>reopened.readCells(p)},selection);
      assert.equal(result.cell.value.value,"2-i");
    } finally {reopened.dispose();}
  } finally {book.dispose();}
});
