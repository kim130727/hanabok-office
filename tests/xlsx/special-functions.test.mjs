import {test} from "node:test";
import assert from "node:assert/strict";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {specialWorkbook,cases} from "../../verification/office-oracle/xlsx-special-cases.mjs";
import {complexBook} from "../../verification/office-oracle/xlsx-complex-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {specialFunctions,mathPlan,insertMath,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>specialFunctions.find(e=>e.name===name);
const plan=(name,args,address="G1")=>mathPlan(entry(name),args,address);
const formula=(name,args)=>plan(name,args).formula;

test("XLSX-701~710 함수 ID, 허수 단위와 차수",()=>{
  assert.equal(specialFunctions.length,10);
  for (const [i,e] of specialFunctions.entries()) {
    assert.equal(e.id,"xlsx."+(701+i));
    const p=plan(e.name,e.example);
    assert.ok(p.formula.includes(e.name+"("));
    assert.equal(p.range,"G1");
    assert.deepEqual(p.formulas,[[p.formula]]);
  }
  assert.equal(formula("BESSELJ",'2, $b$3'),'BESSELJ(2,$B$3)');
  assert.equal(formula("IMCOSH",'"3 + 4i"'),'IMCOSH("3+4i")');
  assert.equal(formula("BESSELI","1.5, 1"),"BESSELI(1.5,1)");
});

test("XLSX-701~710 잘못된 인수, 범위와 순환 참조 차단",()=>{
  for (const e of specialFunctions) {
    const args=e.example.split(",");
    assert.throws(()=>plan(e.name,args.slice(0,e.required-1).join(",")));
    assert.throws(()=>plan(e.name,Array(e.max+1).fill("0").join(",")));
    for (const bad of ["Other!A1","$G$1","XFE1","SUM(A1)","A1:XFD1048576","1E999","1234567890123456",
      '"a"&A5','"m","s")','""+1','"a','"'+"a".repeat(256)+'"'])
      assert.throws(()=>plan(e.name,[bad,...args.slice(1)].join(",")),e.name+" "+bad);
  }
  for (const [name,args] of [
    ["BESSELI","A1,G1"],["BESSELJ","A1,B1:B3"],["BESSELY","1,1E999"],
    ["IMCOT","3+4i"],["IMSEC","A1:A2"],["IMCOSH","A1,"],["BESSELK","2,=1"]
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
function withinPrecision(actual,expected,relative) {
  const [a,b,u]=components(actual),[x,y,v]=components(expected);
  if (u!==v||![a,b,x,y].every(Number.isFinite)) return false;
  const scale=Math.max(Math.abs(x),Math.abs(y));
  return Math.max(Math.abs(a-x),Math.abs(b-y))<=Math.max(1e-15,scale*relative);
}

test("XLSX-701~710 한국어 Excel 실측 3880건과 수식 저장 및 재열기",async()=>{
  const {bytes,before,after}=await specialWorkbook();
  assert.equal(cases.length,3880);
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const {name} of specialFunctions) assert.ok(xml.includes(name+"("),name);
  for (const [i,c] of cases.entries()) for (const row of [before[i],after[i]]) {
    assert.equal(row.original,c.formula);
    assert.equal(row.formula,c.gallery);
    const expected=c.wasm??c.excel;
    if (typeof expected==="number") {
      assert.equal(typeof row.result,"number",c.formula);
      assert.ok(Math.abs(row.result-expected)<=1e-12*Math.abs(expected),c.formula);
      const limit=c.formula.startsWith("BESSELJ(")?8e-5:1e-6;
      assert.ok(Math.abs(row.result-c.excel)<=limit*Math.abs(c.excel),c.formula);
    } else {
      assert.equal(row.result,expected,c.formula);
      if (c.wasm!==undefined) {
        const nearPole=/^IM(COT|CSC)\(/.test(c.formula)&&Math.abs(components(c.excel)[1])>100;
        assert.ok(withinPrecision(c.wasm,c.excel,nearPole?6e-11:1e-12),c.formula);
      }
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

test("XLSX-701~706 복소수 0, 허수 단위와 빈 문자열 재계산",async()=>{
  await withResults(["IMCOSH","IMCOT","IMSEC","IMCSC","IMSECH","IMCSCH"].map(n=>[n,"E7"]),(book,read)=>{
    assert.deepEqual(read(),["1","#NUM!","1","#NUM!","1","#NUM!"]);
    book.editCell(0,6,4,"j");
    assert.deepEqual(read(),["0.54030230586814","-1.31303528549933j","0.648054273663885",
      "-0.850918128239322j","1.85081571768093","-1.18839510577812j"]);
    book.editCell(0,6,4,'=""');
    assert.deepEqual(read(),Array(6).fill("#NUM!"));
  });
});

test("XLSX-701~706 0 근처의 분모와 큰 실수부 및 허수부",async()=>{
  await withResults(["IMCOSH","IMCOT","IMSEC","IMCSC","IMSECH","IMCSCH"].map(n=>[n,"A5"]),(book,read)=>{
    book.editCell(0,4,0,"0.00000001i");
    assert.equal(read()[1],"#NUM!");
    assert.equal(read()[3],"-90071992.5474099i");
    book.editCell(0,4,0,"710");
    assert.equal(read()[0],"#NUM!");
    assert.deepEqual(read().slice(4),["0","0"]);
    book.editCell(0,4,0,"710j");
    assert.deepEqual(read().slice(2,4),["0","0"]);
  });
});

test("XLSX-707~710 베셀 함수의 차수 절삭, 정의역, 오류 전파",async()=>{
  await withResults(["BESSELI","BESSELJ","BESSELK","BESSELY"].map(n=>[n,"B2,B1"]),(book,read)=>{
    const values=read();
    [1.59063685,0.57672481,0.13986588,-0.10703243].forEach((x,i)=>assert.ok(Math.abs(values[i]-x)<1e-8));
    book.editCell(0,0,1,"1.9");
    assert.deepEqual(read(),values);
    book.editCell(0,1,1,"0");
    assert.deepEqual(read(),[0,0,"#NUM!","#NUM!"]);
    book.editCell(0,0,1,"-0.5");
    assert.deepEqual(read(),Array(4).fill("#NUM!"));
    book.editCell(0,0,1,"=1/0");
    assert.deepEqual(read(),Array(4).fill("#DIV/0!"));
  });
});

test("XLSX-707 큰 x와 가변 차수의 재계산을 Excel 실측값에 대조",async()=>{
  await withResults([["BESSELI","B2,B1"]],(book,read)=>{
    for (const [x,n] of [[200,3],[100,2],[200,12],[50,5],[20,3],[-10,1],[0,0]]) {
      book.editCell(0,1,1,String(x));
      book.editCell(0,0,1,String(n));
      const {excel}=cases.find(c=>c.formula==="BESSELI("+x+","+n+")");
      assert.ok(Math.abs(read()[0]/excel-1)<1e-6,x+","+n);
    }
  });
});

test("XLSX-701~710 기존 내용 보호, 복소수 참조와 재열기",async()=>{
  const book=await complexBook();
  try {
    const sheetId=book.readCells({ranges:[]}).sheets[0].sheetId;
    const selection={sheetId,cells:{anchor:{row:0,col:2}}};
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    const insert=(dest,replace)=>insertMath(api,dest,entry("IMCOT"),"A5",replace);
    const dest=()=>readDestination(api,selection);
    const stale=await dest();
    await assert.rejects(insert(stale,false),/확인/);
    book.editCell(0,4,0,"j");
    await assert.rejects(insert(stale,true),/변경/);
    await insert(await dest(),true);
    assert.equal((await dest()).cell.value.value,"-1.31303528549933j");
    const reopened=openWorkbook(book.save());
    try {
      reopened.editCell(0,4,0,"-i");
      const result=await readDestination({readCells:p=>reopened.readCells(p)},selection);
      assert.equal(result.cell.value.value,"1.31303528549933i");
    } finally {reopened.dispose();}
  } finally {book.dispose();}
});
