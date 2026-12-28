import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import ts from "typescript";
import {unzipSync,strFromU8} from "fflate";
import ExcelJS from "exceljs";

const src=await readFile(new URL("../src/adapters/office/templateBinder.ts",import.meta.url),"utf8");
const code=ts.transpileModule(src,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}})
  .outputText.replace(/import\("([^"]+)"\)/g,(_,pkg)=>'import("'+import.meta.resolve(pkg)+'")');
const {buildBoundOfficeBinary:build,prepareTemplateBindings:prepare}=await import("data:text/javascript;base64,"+Buffer.from(code).toString("base64"));
const params={
  docType:"DOCX",documentTitle:"테스트",templateName:"신청",churchName:"예시",
  schemaJson:{type:"object",required:["name","day"],properties:{
    name:{type:"string",default:"A & B"},day:{type:"string",format:"date"},
    amount:{type:"integer",minimum:0},count:{type:"integer"},flag:{type:"boolean",default:false},
    note:{type:"string"},
  }},
  bindingsJson:{name:{target:"Guest"},day:{target:"DateField"},amount:{target:"Budget",format:"currency_krw"},
    count:{target:"Total"},flag:{target:"Enabled"},note:{target:"Notes"}},
  dataJson:{day:"2028-02-29",amount:"23000",count:0},
};

test("CORE-221~226·230 필수값·기본값·형식·보고서",async()=>{
  const {report,values}=prepare(params);
  assert.deepEqual(report.map(r=>r.formattedValue),["A & B","2028년 02월 29일","23,000원","0","false",""]);
  assert.equal(values.flag,false);
  assert.equal(report[0].source,"default");
  for(const dataJson of [{},{day:"2027-02-29"},{day:"2026-01-01",amount:-1},{day:"2026-01-01",amount:1.2}]){
    assert.throws(()=>prepare({...params,dataJson}));
  }
  assert.throws(()=>prepare({...params,bindingsJson:{}}),/필수 바인딩/);
  assert.throws(()=>prepare({...params,bindingsJson:{...params.bindingsJson,day:{target:"Guest"}}}),/중복/);
  const html=await build({...params,docType:"HTML",documentTitle:"<script>"});
  assert.ok(html.textContent.includes("&lt;script&gt;"));
});

test("CORE-227 XLSX 이름과 셀 숫자 서식 재열기",async()=>{
  const xlsx={...params,docType:"XLSX",bindingsJson:{...params.bindingsJson,count:{target:"D9"}}};
  const {bytes}=await build(xlsx);
  const wb=new ExcelJS.Workbook();
  await wb.xlsx.load(bytes);
  const sheet=wb.worksheets[0];
  assert.equal(sheet.getCell("B5").value,23000);
  assert.equal(sheet.getCell("B5").name,"Budget");
  assert.equal(sheet.getCell("B5").numFmt,'#,##0"원"');
  assert.equal(sheet.getCell("D9").value,0);
  assert.throws(()=>prepare({...xlsx,bindingsJson:{...xlsx.bindingsJson,count:{target:"A1"}}}),/겹치는/);
});

test("CORE-228 DOCX 실제 콘텐츠 컨트롤",async()=>{
  const xml=strFromU8(unzipSync((await build(params)).bytes)["word/document.xml"]);
  assert.equal(xml.match(/<w:sdt>/g)?.length,6);
  assert.match(xml,/<w:tag w:val="Guest"\/>.*?<w:sdtContent>.*?A &amp; B/);
});

test("CORE-229 PPTX 레이아웃과 슬라이드의 자리표시자",async()=>{
  const zip=unzipSync((await build({...params,docType:"PPTX"})).bytes);
  const slide=strFromU8(zip["ppt/slides/slide2.xml"]);
  assert.equal(slide.match(/<p:ph\b/g)?.length,5);
  assert.match(slide,/name="Budget".*?23,000원/s);
  assert.match(strFromU8(zip["ppt/slides/slide3.xml"]),/<p:ph\b/);
});
