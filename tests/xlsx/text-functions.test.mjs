import {test} from "node:test";
import assert from "node:assert/strict";
import {zipSync,unzipSync,strToU8,strFromU8} from "fflate";
import {openWorkbook} from "@betteroffice/xlsx";
import {importTsModule} from "../../verification/import-ts.mjs";
import {mathWorkbook} from "../../verification/office-oracle/xlsx-integer-cases.mjs";
import {textWorkbook,cases} from "../../verification/office-oracle/xlsx-text-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";
import {phoneticCells} from "../../src/adapters/office/xlsxPhonetics.js";

const {textFunctions,mathPlan}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const plan=(name,args,phonetics)=>mathPlan(textFunctions.find(e=>e.name===name),args,"G1",phonetics);

test("XLSX-451~460 문자 경계, 큰따옴표 이스케이프와 외부 수식 차단",()=>{
  assert.equal(textFunctions.length,10);
  textFunctions.forEach((e,i)=>{
    assert.equal(e.id,"xlsx."+(451+i));
    assert.ok(plan(e.name,e.example).formula);
    assert.throws(()=>plan(e.name,"G1"),/순환/);
  });
  assert.equal(plan("T",'"a,b""c"').formula,'T("a,b""c")');
  assert.equal(plan("T",'""').formula,'T("")');
  assert.equal(plan("PHONETIC","$A$1:b2").formula,"PHONETIC($A$1:B2)");
  for (const s of ['"a','"a",1','"a"&A2','"x")&SUM(1)','"a\n"','"\uD800"','"\uFFFF"','[other.xlsx]Sheet1!A2'])
    assert.throws(()=>plan("T",s));
  for (const s of ['"abc"',"TRUE","2","G1:G3","A1:B2:C3"]) assert.throws(()=>plan("PHONETIC",s));
  assert.throws(()=>plan("NUMBERVALUE",'"1",",","."," "'));
  assert.throws(()=>plan("DOLLAR","1,2,3"));
  assert.equal(plan("FIXED","1,2,true").formula,"FIXED(1,2,TRUE)");
});

test("XLSX-451~460 한국어 Excel 기준 164건과 수식, 오류 및 WASM 재열기",async()=>{
  const {bytes,before,after}=await textWorkbook();
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const name of ["UNICHAR","UNICODE","NUMBERVALUE"]) assert.ok(xml.includes("_xlfn."+name+"("));
  assert.equal(cases.length,164);
  for (const [i,c] of cases.entries()) for (const row of [before[i],after[i]]) {
    assert.equal(row.original,c.formula);
    assert.equal(row.formula,c.gallery);
    if (typeof c.excel==="number") assert.ok(typeof row.result==="number"&&Math.abs(row.result-c.excel)<=1e-12*Math.abs(c.excel),c.formula);
    else assert.equal(row.result,c.excel,c.formula);
  }
});

test("XLSX-456~458 구분자·원화·고정 소수점 참조 변경 시 재계산",async()=>{
  const book=await mathWorkbook();
  try {
    const {sheets,version}=book.readCells({ranges:[]});
    const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"G1:I1"}};
    const formulas=[plan("NUMBERVALUE",'C2,",","."'),plan("DOLLAR","A1"),plan("FIXED","A1,1,TRUE")].map(p=>p.formula);
    assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas:[formulas]}]}).ok);
    const values=()=>book.readCells({ranges:[target]}).ranges[0].cells[0].map(c=>c.value.value);
    assert.deepEqual(values(),["#VALUE!","₩3","3.0"]);
    book.editCell(0,1,2,"1.234,56");
    book.editCell(0,0,0,"-1234");
    assert.deepEqual(values(),[1234.56,"-₩1,234","-1234.0"]);
  } finally {book.dispose();}
});

test("XLSX-460 발음 정보 보존, 원문과 발음 분리 및 참조 변경",async()=>{
  const original=await mathWorkbook();
  const pkg=unzipSync(original.save());
  original.dispose();
  const sst="xl/sharedStrings.xml";
  const ruby='<rPh sb="0" eb="2"><t>トウキョウ</t></rPh>';
  pkg[sst]=strToU8(strFromU8(pkg[sst]).replace("<t>x</t>",'<t>東京</t>'+ruby+'<phoneticPr fontId="0"/>'));
  const bytes=zipSync(pkg);
  const readings=phoneticCells(bytes,"Math");
  assert.deepEqual(readings.get("C2"),{joined:"東京トウキョウ",reading:"トウキョウ"});
  assert.equal(phoneticCells(bytes,"other").size,0);
  const book=openWorkbook(bytes);
  try {
    const {sheets,version}=book.readCells({ranges:[]});
    const target={sheetId:sheets[0].sheetId,range:{kind:"a1",a1:"G1"}};
    const {formulas}=plan("PHONETIC","C2",readings);
    assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target,formulas}]}).ok);
    const value=b=>b.readCells({ranges:[target]}).ranges[0].cells[0][0].value.value;
    assert.equal(value(book),"トウキョウ");
    const saved=book.save();
    assert.ok(strFromU8(unzipSync(saved)[sst]).includes(ruby));
    const reopened=openWorkbook(saved);
    try {assert.equal(value(reopened),"トウキョウ");} finally {reopened.dispose();}
    book.editCell(0,1,2,"새 값");
    assert.equal(value(book),"새 값");
  } finally {book.dispose();}
});
