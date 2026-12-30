import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";

const {empty,markCode,readMark,indexCode,indexOptions,indexRows,citation}=await importTsModule("src/adapters/office/docxIndex.ts");
const mark={...empty,main:"문서",sub:"삽입"};

test("DOCX-561~564 기본·하위 항목과 교차 참조 및 범위 책갈피",()=>{
  for(const patch of [{},{see:"표 참조"},{bookmark:"Range_1"}]){
    const item={...mark,...patch};
    assert.deepEqual(readMark(markCode(item)),item);
  }
  assert.equal(readMark(' XE "문서" \\r Range_1 ').bookmark,"Range_1");
  assert.equal(markCode({...mark,see:"표 참조"}),'XE "문서:삽입" \\t "표 참조"');
});
test("DOCX-561~564 잘못된 필드와 충돌 방지",()=>{
  for(const main of [" ","주:부",'입력" \\r A',"하나\\둘","\u0001"])
    assert.throws(()=>markCode({...mark,main}));
  assert.throws(()=>markCode({...mark,see:"기타",bookmark:"B"}));
  for(const s of ['XE "a:b:c"','XE "a" \\f "x"','XE "a" \\t "x" \\r y']) assert.throws(()=>readMark(s));
});
test("DOCX-565~568 로캘에 따른 그룹, 범위와 쪽번호 정렬, 중복 통합",()=>{
  const item=(main,page,sub="")=>({...empty,main,page,sub});
  const data=[item("Örebro","3"),item("Zulu","4"),item("가방","11"),item("가방","2"),item("가방","2"),
    item("가방","4–6","여행"),item("공책","1")];
  const rows=indexRows(data,"ko-KR",true);
  assert.deepEqual(rows.slice(0,4).map(r=>[r.label,r.refs]),[["ㄱ",""],["가방","2, 11"],["여행","4–6"],["공책","1"]]);
  assert.deepEqual(indexRows(data.slice(0,2),"sv-SE",true).map(r=>r.label),["Z","Zulu","Ö","Örebro"]);
  assert.deepEqual(indexRows(data.slice(0,2),"en-US",false).map(r=>r.label),["Örebro","Zulu"]);
  assert.throws(()=>indexRows([],"ko-KR",true));
  for(const locale of ["ko-KR","sv-SE","en-US"]) for(const heads of [true,false])
    assert.deepEqual(indexOptions(indexCode(locale,heads)),{locale,heads});
  assert.throws(()=>indexOptions("INDEX \\b External"));
});
test("DOCX-569 인용 태그 대소문자 유지 및 필드 옵션 삽입 방지",()=>{
  assert.equal(citation("문서Ab-21"),"CITATION 문서Ab-21");
  for(const s of ["",'Tag"',"Tag \\m Foo","\n"]) assert.throws(()=>citation(s));
});
