import {test} from "node:test";
import assert from "node:assert/strict";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {mathWorkbook} from "../../verification/office-oracle/xlsx-integer-cases.mjs";
import {legacyWorkbook,cases} from "../../verification/office-oracle/xlsx-legacy-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {legacyFunctions,mathPlan,insertMath,readDestination}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const entry=name=>legacyFunctions.find(item=>item.name===name);
const plan=(name,args,address="G1",source)=>mathPlan(entry(name),args,address,undefined,source);

test("XLSX-471~480 바이트·패턴 인수, 반복 제한, 배열과 주소 검증",()=>{
  assert.equal(legacyFunctions.length,10);
  legacyFunctions.forEach((e,i)=>{
    assert.equal(e.id,"xlsx."+(471+i));
    assert.ok(plan(e.name,e.example).formula);
  });
  for (const [name,args] of [
    ["LEFTB","G1,1"],["RIGHTB","A1,2,3"],["MIDB","A1,1"],["LENB","A1:B2"],
    ["REPLACEB",'A1,2,1,"x"&A2'],["SEARCHB",'"*",A2'],["DETECTLANGUAGE","Sheet2!A1"],
    ["REGEXTEST",'"a","x",2'],["REGEXREPLACE",'"a","x",A2'],["REGEXEXTRACT",'"a","x",3']
  ]) assert.throws(()=>plan(name,args));
  for (const pattern of ["[","(a+)+","(?=a)","(a)\\1","a{999}","a+a+a+","a".repeat(129)])
    assert.throws(()=>plan("REGEXTEST",'"aaa","'+pattern+'"'));
  assert.equal(plan("REGEXEXTRACT",'"1,22,333","\\d+",1',"Z5").range,"Z5:AB5");
  assert.equal(plan("REGEXEXTRACT",'"12","(\\d)(\\d)",2').range,"G1:H1");
  assert.throws(()=>plan("REGEXEXTRACT",'H1,".",1',"G1","abc"),/순환/);
  assert.throws(()=>plan("REGEXEXTRACT",'"ab",".",1',"XFD1"),/32/);
  assert.throws(()=>plan("REGEXEXTRACT",'"'+"x".repeat(33)+'",".",1'),/32/);
  assert.throws(()=>plan("REGEXREPLACE",'"abc",".","'+"x".repeat(100)+'"'),/255/);
  assert.throws(()=>plan("REGEXTEST",'A1,"."',"G1","x".repeat(256)),/255/);
});

test("XLSX-471~480 한국어 Excel 바이트 경계와 미지원 원식의 호환 결과 125건",async()=>{
  const {bytes,before,after}=await legacyWorkbook();
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const fn of ["REGEXTEST","REGEXEXTRACT","REGEXREPLACE"]) assert.ok(xml.includes("_xlfn."+fn+"("));
  assert.equal(cases.length,125);
  assert.equal(cases.filter(c=>c.originalExcel==="#NAME?").length,22);
  for (const [i,c] of cases.entries()) for (const row of [before[i],after[i]]) {
    assert.equal(row.original,c.formula);
    assert.equal(row.formula,c.gallery);
    assert.equal(row.result,c.excel,c.formula);
  }
});

test("XLSX-471~479 참조 재계산, 추출 범위 보호와 이전 값 무효화",async()=>{
  const book=await mathWorkbook();
  try {
    const {sheets}=book.readCells({ranges:[]});
    const sheetId=sheets[0].sheetId;
    const api={readCells:p=>book.readCells(p),applyEdits:p=>book.applyEdits(p)};
    const insert=async(col,name,args)=>{
      const dest=await readDestination(api,{sheetId,cells:{anchor:{row:0,col}}});
      return insertMath(api,dest,entry(name),args,false);
    };
    book.editCell(0,1,2,"가12b34");
    book.editCell(0,0,10,"보호");
    await insert(6,"LEFTB","C2,2");
    await insert(7,"LENB","C2");
    await insert(8,"SEARCHB",'"B",C2');
    const extract=()=>insert(9,"REGEXEXTRACT",'C2,"[0-9]+",1');
    await assert.rejects(extract,/기존 내용/);
    book.editCell(0,0,10,"");
    await extract();
    const read=()=>book.readCells({ranges:[{sheetId,range:{kind:"a1",a1:"G1:K1"}}]}).ranges[0].cells[0].map(c=>c.value.value);
    assert.deepEqual(read(),["가",7,5,"12","34"]);
    book.editCell(0,1,2,"A한B");
    assert.deepEqual(read(),["A ",4,4,"#N/A","#N/A"]);
  } finally {book.dispose();}
});

test("XLSX-480 연결 서비스 없이 언어 추정 결과 저장 및 변경 감지",async()=>{
  const book=await mathWorkbook();
  try {
    book.editCell(0,1,2,"안녕하세요");
    const {sheets,version}=book.readCells({ranges:[]});
    const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"G1:K1"}};
    const formulas=["C2",'"Hello world"','"こんにちは"','"你好"','"123"'].map(input=>plan("DETECTLANGUAGE",input,"G1","안녕하세요").formula);
    assert.ok(formulas.every(f=>!f.includes("DETECTLANGUAGE(")));
    assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas:[formulas]}]}).ok);
    const read=b=>b.readCells({ranges:[target]}).ranges[0].cells[0].map(c=>c.value.value);
    const saved=book.save(),reopened=openWorkbook(saved);
    try {assert.deepEqual(read(reopened),["ko","en","ja","zh-Hans","#N/A"]);}
    finally {reopened.dispose();}
    book.editCell(0,1,2,"Hello");
    assert.equal(read(book)[0],"#N/A");
  } finally {book.dispose();}
});
