import {test} from "node:test";
import assert from "node:assert/strict";
import {zipSync,unzipSync,strToU8,strFromU8} from "fflate";
import {importTsModule} from "../../verification/import-ts.mjs";
import {mathWorkbook} from "../../verification/office-oracle/xlsx-integer-cases.mjs";
import {roundingWorkbook,cases} from "../../verification/office-oracle/xlsx-rounding-cases.mjs";
import {normalizeXlsxFormulaCaches} from "../../src/adapters/office/xlsxFormulaCaches.js";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

const {roundingFunctions,mathFormula}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const formula=(name,args)=>mathFormula(roundingFunctions.find(e=>e.name===name),args,"G1");
test("XLSX-411~420 배수 선택, 개별 셀, 범위와 순환 참조",()=>{
  assert.equal(cases.length,97);
  roundingFunctions.forEach((entry,i)=>{
    assert.equal(entry.id,"xlsx."+(411+i));
    assert.ok(cases.some(c=>c.formula.startsWith(entry.name+"(")));
    assert.ok(formula(entry.name,entry.example));
    assert.throws(()=>formula(entry.name,"G1"+(["one","optional","many"].includes(entry.arity)?"":",1")),/순환/);
  });
  for (const name of ["CEILING.PRECISE","FLOOR.PRECISE","ISO.CEILING"]) {
    assert.equal(formula(name,"a1"),name+"(A1)");
    assert.throws(()=>formula(name,"1,2,3"));
    assert.throws(()=>formula(name,"1,A1:A3"));
  }
  assert.equal(formula("MULTINOMIAL","a1:a3,4"),"MULTINOMIAL(A1:A3,4)");
  for (const name of ["CEILING","FLOOR","COMBIN","COMBINA"]) {
    assert.throws(()=>formula(name,"2"));
    assert.throws(()=>formula(name,"2,B1:B2"));
  }
});

test("XLSX-411~420 Excel 기준 97건과 저장 캐시 및 WASM 재열기",async()=>{
  const {bytes,before,after}=await roundingWorkbook();
  const pkg=inspectOoxmlPackage(bytes,"xlsx");
  assert.deepEqual(pkg.errors,[]);
  const xml=pkg.readPartText("xl/worksheets/sheet1.xml");
  const cached=[...xml.matchAll(/<c r="G(\d+)"[^>]*><f>[^<]+<\/f><v>([^<]+)<\/v>/g)];
  assert.equal(cached.length,cases.length);
  assert.doesNotMatch(xml,/<v>-?\d{250}/);
  assert.strictEqual(normalizeXlsxFormulaCaches(bytes),bytes);
  for (const [i,c] of cases.entries()) {
    assert.equal(+cached[i][1],i+1);
    for (const row of [before[i],after[i]]) {
      assert.equal(row.original,c.formula);
      assert.equal(row.formula,c.gallery);
      if (typeof c.excel==="string") assert.equal(row.result,c.excel,c.formula);
      else assert.ok(typeof row.result==="number"&&Math.abs(row.result-c.excel)<=1e-12*Math.abs(c.excel),c.formula);
      assert.equal(typeof row.result==="number"?Number(cached[i][2]):cached[i][2],row.result,c.formula);
    }
  }
});

test("XLSX-412·418·420 참조값 변경 후에도 호환 수식 재계산",async()=>{
  const book=await mathWorkbook();
  try {
    const {sheets}=book.readCells({ranges:[]});
    const target=a1=>({sheetId:sheets[0].sheetId,range:{kind:"a1",a1}});
    function set(a1,formulas) {
      const {version}=book.readCells({ranges:[]});
      assert.ok(book.applyEdits({expectVersion:version,steps:[{op:"setFormulas",target:target(a1),formulas:[formulas]}]}).ok);
    }
    const values=()=>book.readCells({ranges:[target("G1:I1")]}).ranges[0].cells[0].map(c=>c.value.value);
    set("G1:I1",[formula("FLOOR","A1,B1"),formula("FACTDOUBLE","A1"),formula("COMBINA","A1,B1")]);
    assert.deepEqual(values(),[3,3,3]);
    set("A1:B1",["3","4"]);
    assert.deepEqual(values(),[0,3,15]);
    set("A1:B1",["-1","0"]);
    assert.deepEqual(values(),["#DIV/0!",1,"#NUM!"]);
    set("A1:B1",["-4.3","-2"]);
    assert.equal(values()[0],-4);
    set("A1:B1",["0.3","0.1"]);
    assert.ok(Math.abs(values()[0]-0.3)<1e-14);
  } finally {book.dispose();}
});

test("XLSX-417·418 숫자 수식 캐시 외의 셀과 패키지 부품 보존",()=>{
  const digits="7"+"0".repeat(306);
  const cell="<f>FACT(170)</f><v>"+digits+"</v></c>";
  const rest='<c t="str">'+cell+"<c><v>"+digits+"</v></c>";
  const path="xl/worksheets/sheet1.xml";
  const bytes=zipSync({[path]:strToU8('<c t="n">'+cell+rest),"customXml/test.xml":strToU8(rest)});
  const result=unzipSync(normalizeXlsxFormulaCaches(bytes));
  assert.equal(strFromU8(result[path]),'<c t="n">'+cell.replace(digits,"7e+306")+rest);
  assert.equal(strFromU8(result["customXml/test.xml"]),rest);
});
