import {test} from "node:test";
import assert from "node:assert/strict";
import {zipSync,unzipSync,strToU8,strFromU8} from "fflate";
import {importTsModule} from "../../verification/import-ts.mjs";
import {mathWorkbook} from "../../verification/office-oracle/xlsx-integer-cases.mjs";
import {hyperbolicWorkbook,cases} from "../../verification/office-oracle/xlsx-hyperbolic-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";
import {normalizeXlsxFormulaCaches} from "../../src/adapters/office/xlsxFormulaCaches.js";

const {hyperbolicFunctions,mathFormula,atanhBoundary}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const formula=(name,arg)=>mathFormula(hyperbolicFunctions.find(e=>e.name===name),arg,"G1");

test("XLSX-431~440 단일 인수, 셀 주소, ATANH 경계 안내",()=>{
  assert.equal(hyperbolicFunctions.length,9);
  hyperbolicFunctions.forEach((entry,i)=>{
    assert.equal(entry.id,"xlsx."+(431+i));
    assert.ok(cases.some(c=>c.formula.startsWith(entry.name+"(")));
    assert.equal(formula(entry.name,entry.example),entry.name+"("+entry.example+")");
    assert.throws(()=>formula(entry.name,"A1:B1"),/범위/);
    assert.throws(()=>formula(entry.name,"$G$1"),/순환/);
    assert.throws(()=>formula(entry.name,"1,2"));
  });
  for (const value of ["1","-1","1.00000000000001","-2"]) assert.match(atanhBoundary(value),/#NUM!/);
  for (const value of ["0.999999999999999","-0.999999999999999","$A$1"]) assert.doesNotMatch(atanhBoundary(value),/#NUM!/);
});

function check(actual,expected,label) {
  if (typeof expected==="string") assert.equal(actual,expected,label);
  else assert.ok(typeof actual==="number"&&Math.abs(actual-expected)<=1e-12*Math.abs(expected),
    label+" expected "+expected+" got "+actual);
}

test("XLSX-431~440 Excel 계산 201건과 수식, 캐시, WASM 재열기",async()=>{
  const {bytes,before,after}=await hyperbolicWorkbook();
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  for (const name of ["ACOTH","SECH","CSCH"]) assert.ok(xml.includes("<f>_xlfn."+name+"("));
  const cached=[...xml.matchAll(/<c r="G(\d+)"[^>]*><f>[^<]+<\/f><v>([^<]+)<\/v>/g)];
  assert.equal(cases.length,201);
  assert.equal(cases.filter(c=>typeof c.excel==="string").length,69);
  assert.equal(cached.length,cases.length);
  assert.strictEqual(normalizeXlsxFormulaCaches(bytes),bytes);
  for (const [i,c] of cases.entries()) {
    assert.equal(+cached[i][1],i+1);
    for (const row of [before[i],after[i]]) {
      assert.equal(row.original,c.formula);
      assert.equal(row.formula,c.gallery);
      check(row.result,c.excel,c.formula);
      // Excel stores zero without a sign, including CSCH(-1000) after underflow.
      const stored=typeof row.result==="number"?Number(cached[i][2]):cached[i][2];
      assert.ok(stored===row.result,c.formula);
    }
  }
});

test("XLSX-431~440 참조 변경 시 특이점과 일반 입력 사이 재계산",async()=>{
  const book=await mathWorkbook();
  try {
    const {sheets}=book.readCells({ranges:[]});
    const target=a1=>({sheetId:sheets[0].sheetId,range:{kind:"a1",a1}});
    function set(a1,formulas) {
      const {version}=book.readCells({ranges:[]});
      assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target:target(a1),formulas:[formulas]}]}).ok);
    }
    set("G1:O1",hyperbolicFunctions.map(e=>formula(e.name,"$A$1")));
    for (const arg of ["-0.999999999999999","-1","0","1","1.00000000000001","2","710","134217728","1E+200","0.5"]) {
      set("A1",[arg]);
      const cells=book.readCells({ranges:[target("G1:O1")]}).ranges[0].cells[0];
      hyperbolicFunctions.forEach((entry,i)=>{
        const sample=cases.find(c=>c.formula===entry.name+"("+arg+")");
        if (sample) check(cells[i].value.value,sample.excel,sample.formula);
      });
    }
  } finally {book.dispose();}
});

test("XLSX-438·439 소수점이 긴 캐시는 숫자 수식만 변환",()=>{
  const digits="-0."+"0".repeat(307)+"25";
  const value="<v>"+digits+"</v></c>";
  const cell="<f>_xlfn.CSCH(-709)</f>"+value;
  const rest='<c t="str">'+cell+"<c>"+value;
  const path="xl/worksheets/sheet1.xml";
  const bytes=zipSync({[path]:strToU8('<c t="n">'+cell+rest),"customXml/test.xml":strToU8(rest)});
  const result=unzipSync(normalizeXlsxFormulaCaches(bytes));
  assert.equal(strFromU8(result[path]),'<c t="n">'+cell.replace(digits,"-2.5e-308")+rest);
  assert.equal(strFromU8(result["customXml/test.xml"]),rest);
});
