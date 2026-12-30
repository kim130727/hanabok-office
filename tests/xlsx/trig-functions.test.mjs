import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";
import {mathWorkbook} from "../../verification/office-oracle/xlsx-integer-cases.mjs";
import {trigWorkbook,cases} from "../../verification/office-oracle/xlsx-trig-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {trigFunctions,mathFormula}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const formula=(name,args)=>mathFormula(trigFunctions.find(e=>e.name===name),args,"G1");
test("XLSX-421~430 명령, 좌표 순서, 참조와 개수 검사",()=>{
  assert.equal(trigFunctions.length,10);
  trigFunctions.forEach((entry,i)=>{
    assert.equal(entry.id,"xlsx."+(421+i));
    assert.ok(cases.some(c=>c.formula.startsWith(entry.name+"(")));
    assert.equal(formula(entry.name,entry.example),entry.name+"("+entry.example.replaceAll(" ","")+")");
    const tail=entry.name==="ATAN2"?",1":"";
    assert.throws(()=>formula(entry.name,"A1:A3"+tail),/범위/);
    assert.throws(()=>formula(entry.name,"$G$1"+tail),/순환/);
    assert.throws(()=>formula(entry.name,"1,2"+tail));
  });
  assert.throws(()=>formula("ATAN2","1"),/x 좌표/);
  assert.throws(()=>formula("ATAN2","A2,G1"),/순환/);
  assert.equal(formula("ATAN2","$a2, b$1"),"ATAN2($A2,B$1)");
});

function matches(actual,expected) {
  return typeof expected==="string"?actual===expected:
    typeof actual==="number"&&Math.abs(actual-expected)<=1e-12*Math.abs(expected);
}

test("XLSX-421~430 Excel 기준 130건, 알려진 차이 6건과 저장·재열기",async()=>{
  const {bytes,before,after}=await trigWorkbook();
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const name of ["COT","ACOT","SEC","CSC","COTH"]) assert.ok(xml.includes("<f>_xlfn."+name+"("));
  const cached=[...xml.matchAll(/<c r="G(\d+)"[^>]*><f>[^<]+<\/f><v>([^<]+)<\/v>/g)];
  assert.equal(cases.length,130);
  assert.equal(cached.length,cases.length);
  assert.equal(cases.filter(c=>typeof c.excel==="string").length,36);
  assert.equal(cases.filter(c=>c.wasm!==undefined).length,6);
  for (const [i,c] of cases.entries()) {
    assert.equal(+cached[i][1],i+1);
    for (const row of [before[i],after[i]]) {
      assert.equal(row.original,c.formula);
      assert.equal(row.formula,c.gallery);
      assert.equal(matches(row.result,c.excel),c.wasm===undefined,c.formula);
      if (c.wasm!==undefined) assert.ok(matches(row.result,c.wasm),c.formula);
      assert.equal(typeof row.result==="number"?Number(cached[i][2]):cached[i][2],row.result,c.formula);
    }
  }
});

test("XLSX-425·430 좌표와 쌍곡코탄젠트 참조가 바뀌면 재계산",async()=>{
  const book=await mathWorkbook();
  try {
    const {sheets}=book.readCells({ranges:[]});
    const target=a1=>({sheetId:sheets[0].sheetId,range:{kind:"a1",a1}});
    function set(a1,formulas) {
      const {version}=book.readCells({ranges:[]});
      assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target:target(a1),formulas:[formulas]}]}).ok);
    }
    const values=()=>book.readCells({ranges:[target("G1:H1")]}).ranges[0].cells[0].map(c=>c.value.value);
    set("G1:H1",[formula("ATAN2","A1,B1"),formula("COTH","A1")]);
    assert.ok(matches(values()[0],Math.atan2(1,3)));
    assert.ok(matches(values()[1],1/Math.tanh(3)));
    set("A1:B1",["0","0"]);
    assert.deepEqual(values(),["#DIV/0!","#DIV/0!"]);
    set("A1:B1",["-134217728","1"]);
    assert.ok(matches(values()[0],Math.atan2(1,-134217728)));
    assert.equal(values()[1],-1);
    set("A1:B1",["134217728","-1"]);
    assert.equal(values()[1],1);
  } finally {book.dispose();}
});
