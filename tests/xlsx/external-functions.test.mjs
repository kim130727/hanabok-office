import test from "node:test";
import assert from "node:assert/strict";
import {openWorkbook} from "@betteroffice/xlsx";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {importTsModule} from "../../verification/import-ts.mjs";
import {mathWorkbook} from "../../verification/office-oracle/xlsx-integer-cases.mjs";
import {externalFixture,formulas} from "../../verification/office-oracle/xlsx-external-cases.mjs";
import {externalCalls,externalChanged,readExternalIndex,assertExternalPreserved} from "../../src/adapters/office/xlsxExternalFunctions.js";
import {checkOfficeSave} from "../../src/adapters/office/officeSaveGuard.js";
import {normalizeXlsxFormulaCaches} from "../../src/adapters/office/xlsxFormulaCaches.js";

const {externalFunctions,mathPlan,insertMath}=await importTsModule("src/adapters/office/xlsxIntegerFunctions.ts");
const bytes=await externalFixture();
const before=readExternalIndex(bytes);
const sheet="xl/worksheets/sheet2.xml";
function change(fn,path=sheet) {
  const parts=unzipSync(bytes);
  const xml=strFromU8(parts[path]),next=fn(xml);
  assert.notEqual(xml,next);
  parts[path]=strToU8(next);
  return zipSync(parts);
}

test("XLSX-771~780 함수별 명령과 실행 거부, 셀 쓰기 없음",async()=>{
  assert.equal(externalFunctions.length,10);
  for (const [i,entry] of externalFunctions.entries()) {
    assert.equal(entry.id,"xlsx."+(771+i));
    assert.deepEqual(externalCalls(formulas[i]),[entry.name]);
    assert.throws(()=>mathPlan(entry,"A1","B1"),/삽입하거나 실행할 수 없습니다/);
    const api={applyEdits:()=>assert.fail("쓰기 거부 전 호출")};
    await assert.rejects(insertMath(api,{target:{range:{a1:"B1"}}},entry,"A1",true),new RegExp(entry.name));
  }
});

test("XLSX-771~780 중첩, 접두사, 대소문자, 문자열과 인용 시트 구분",()=>{
  assert.deepEqual(externalCalls('=IFERROR(@_xlfn._xlws.WebService (A1),rtd("p",,B1))'),["WEBSERVICE","RTD"]);
  assert.deepEqual(externalCalls('CUBESETCOUNT(CUBESET("a","x"))'),["CUBESETCOUNT","CUBESET"]);
  for (const f of ['"RTD(""a"")"','\'a\'\'WEBSERVICE(\'!A1','Table[RTD(]','MYCUBEVALUE(1)','한글RTD(1)','RTD1','COUNT(A1)'])
    assert.deepEqual(externalCalls(f),[],f);
  assert.equal(before.names.size,10);
  assert.equal(before.records.length,11);
});

test("XLSX-771~780 실제 WASM에서 다른 셀 편집 후 원문·캐시·오류 보존과 재열기",async()=>{
  (await mathWorkbook()).dispose();
  let current=bytes;
  for (let i=0;i<2;i++) {
    const book=openWorkbook(current);
    try {
      book.editCell(0,1,3,String(40+i));
      current=assertExternalPreserved(before,normalizeXlsxFormulaCaches(book.save()));
      assert.equal(checkOfficeSave(bytes,current,"xlsx"),null);
      assert.equal(externalChanged(before,readExternalIndex(current)),false);
    } finally {book.dispose();}
  }
  const xml=strFromU8(unzipSync(current)[sheet]);
  assert.match(xml,/#N\/A/);
  assert.match(xml,/표본 항목/);
});

test("XLSX-771~780 기존 수식 삭제·교체·이동, 캐시 변경과 새 호출의 저장 차단",()=>{
  const variants=[
    s=>s.replace("CUBEMEMBER(","SUM("),s=>s.replace("LocalFixture","another"),
    s=>s.replace(' r="A3"',' r="C3"'),s=>s.replace("<v>2</v>","<v>5</v>"),
    s=>s.replace("#N/A","#REF!"),s=>s.replace(/<f>&quot;WEBSERVICE[^<]+<\/f>/,"<f>RTD(A1)</f>"),
  ];
  for (const variant of variants) {
    const modified=change(variant);
    assert.throws(()=>assertExternalPreserved(before,modified),/작업을 중단/);
    assert.equal(checkOfficeSave(bytes,modified,"xlsx"),"EXTERNAL_FORMULA_LOSS");
  }
  assert.equal(checkOfficeSave(new ArrayBuffer(0),bytes,"xlsx"),"EXTERNAL_FORMULA_LOSS");
});

test("XLSX-771~780 XML 문자 참조와 분리된 텍스트는 같은 원문으로 비교",()=>{
  const modified=change(s=>s.replace("CUBEMEMBER(","CUB&#69;<!--x--><![CDATA[MEMBER]]>("));
  assert.equal(assertExternalPreserved(before,modified),modified);
  assert.equal(checkOfficeSave(bytes,modified,"xlsx"),null);
});

test("XLSX-771~780 공유 수식의 종속 셀과 정의된 이름도 검사",()=>{
  const shared=change(s=>s.replace("<f>CUBEMEMBER(","<f t=\"shared\" si=\"5\" ref=\"A1:A2\">CUBEMEMBER(")
    .replace(/<f>CUBEVALUE[^<]+<\/f>/,'<f t="shared" si="5"/>'));
  assert.equal(readExternalIndex(shared).records.length,11);
  const lost=unzipSync(shared);
  lost[sheet]=strToU8(strFromU8(lost[sheet]).replace('<f t="shared" si="5"/>',""));
  assert.equal(checkOfficeSave(shared,zipSync(lost),"xlsx"),"EXTERNAL_FORMULA_LOSS");
  const named=change(s=>s.replace("</workbook>",'<definedNames><definedName name="report">_xlfn.WEBSERVICE(A1)</definedName></definedNames></workbook>'),"xl/workbook.xml");
  assert.equal(readExternalIndex(named).records.length,12);
  assert.equal(checkOfficeSave(named,bytes,"xlsx"),"EXTERNAL_FORMULA_LOSS");
});
