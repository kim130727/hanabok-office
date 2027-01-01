import {numberCode} from "../../src/adapters/office/xlsxNumberFormat.js";
import test from "node:test";
import assert from "node:assert/strict";
import {previewFormatString as preview} from "../../src/adapters/office/xlsxFormatString.js";
import {exercise} from "../../verification/office-oracle/write-xlsx-format-string.mjs";
import {xml,samples} from "../../verification/office-oracle/xlsx-format-string-cases.mjs";
import {editStyle,inspectStyle} from "../../src/adapters/office/xlsxCellStyle.js";
import {checkOfficeSave} from "../../src/adapters/office/officeSaveGuard.js";

const {source,first,second}=await exercise();
const info=(bytes,address="A1")=>inspectStyle(bytes,"Data",address);
const data="xl/worksheets/sheet1.xml",archive="xl/worksheets/sheet2.xml";
const apply=(bytes,address,code)=>editStyle(bytes,"Data",address,{numberFormat:{kind:"custom",code}});
test("XLSX-981 백슬래시 리터럴은 배율과 구역 분리에 관여하지 않는다",()=>{
  assert.equal(preview("0\\%",42),"42%");
  assert.equal(preview("0\\;0",12),"1;2");
  assert.equal(preview("0\\\\",42),"42\\");
  for (const [address,,code] of samples) {
    assert.equal(info(first,address).formatCode,code);
    assert.equal(info(second,address).formatCode,code);
  }
  assert.equal(checkOfficeSave(source,second,"xlsx"),null);
});
test("XLSX-982 인용 문자열, 네 구역과 XML 특수 문자 보존",()=>{
  const code=samples[9][2];
  assert.deepEqual([12,-12,0,"ABC"].map(v=>preview(code,v)),["12u;v","(12)","-","ID: ABC"]);
  assert.equal(preview('0"*#%?;"',5),"5*#%?;");
  assert.match(xml(first),/kg &amp; &lt;box&gt;&quot;/);
  assert.equal(xml(source,"xl/sharedStrings.xml"),xml(first,"xl/sharedStrings.xml"));
});
test("XLSX-983 별표 패딩은 각 구역마다 독립적으로 적용",()=>{
  assert.equal(preview("0*-",7,6),"7-----");
  assert.equal(preview("* 0;*-0",-12,6),"----12");
  assert.equal(preview("0*-",1234,2),"1234");
  assert.equal(preview("0\\*",5),"5*");
});
test("XLSX-984 밑줄 공백은 뒤 문자 폭을 예약하고 형식을 유지",()=>{
  assert.equal(preview("0_)",42),"42 ");
  assert.equal(preview("_($0_)",42)," $42 ");
  assert.equal(info(second,"A4").formatCode,"0_)");
  assert.equal(info(second).font,"Arial");
});
test("XLSX-985 고정 자릿수와 수식 재계산, 서식 ID 재사용",()=>{
  assert.equal(preview("000000",42),"000042");
  assert.equal(preview("0000.00",0),"0000.00");
  assert.equal(info(second,"A5").numFmtId,info(second,"B2").numFmtId);
  assert.equal(apply(first,"A5","000000"),first);
  assert.match(xml(first,data),/<f>B1\*2<\/f><v>20<\/v>/);
  assert.match(xml(second,data),/<f>B1\*2<\/f><v>30<\/v>/);
});
test("XLSX-986 선택 자리와 그룹 구분, 0 숨김",()=>{
  assert.equal(preview("#,##0.###",1234567.34),"1,234,567.34");
  assert.equal(preview("#",0),"");
  assert.equal(preview("0.##;-0.##;;@",0),"");
});
test("XLSX-987 물음표는 불필요한 0 대신 공백 예약",()=>{
  assert.equal(preview("??0.???",12.3)," 12.3  ");
  assert.equal(preview("0.???",1.2345),"1.235");
  assert.equal(preview("0.??0",12.3),"12.300");
});
test("XLSX-988 배율 쉼표는 숫자 값을 바꾸지 않는다",()=>{
  assert.equal(preview("0.00,,",1250000),"1.25");
  assert.equal(preview('#,##0," K"',1234000),"1,234 K");
  assert.match(xml(second,data),/<v>1250000<\/v>/);
  assert.equal(xml(first,archive),xml(source,archive));
});
test("XLSX-989 퍼센트 배율 하나와 이스케이프한 추가 기호를 구별",()=>{
  assert.equal(preview('0.00%"%"',0.0123),"1.23%%");
  assert.equal(preview("0.0%\\%",0.015),"1.5%%");
  assert.equal(preview('0.00"%%"',0.0123),"0.01%%");
  assert.equal(preview("0%;(0%)",-0.25),"(25%)");
  assert.throws(()=>apply(source,"A9","0.00%%"),/배율 기호/);
});
test("XLSX-990 잘못된 서식은 적용 전에 거부하고 원본 보존",()=>{
  const before=source.slice();
  for (const code of [undefined,42,""," ","0".repeat(256),'0"kg',"0\\","0_","0*","0*-*x",
    "0.0.0","0;0;0;@;@","0;0;0;0","0@","0,,0","0\n","0[broken]","0_x000D_","0.0% %"]) {
    assert.throws(()=>numberCode({kind:"custom",code}));
    assert.throws(()=>apply(source,"A1",code));
  }
  assert.deepEqual(source,before);
  assert.throws(()=>apply(source,"A1:A4097","0"),/4,096/);
  const next=apply(source,"D11:E12","000");
  assert.equal(info(next,"E12").formatCode,"000");
});
