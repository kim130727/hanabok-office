import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";

const {fields,kinds,codeOf,parseCode,resolveField,metadataDate,documentName,pageCounts}=
  await importTsModule("src/adapters/office/docxInfoFields.ts");
const values={properties:[{name:"담당 부서",value:"기획팀"}],filename:"안내",author:"작성팀",title:"공고",subject:"연간 계획",
  SAVEDATE:"2025-01-03T10:00:00Z",CREATEDATE:"2025-01-02T23:30:12-05:00",PRINTDATE:""};
const resolve=kind=>resolveField({kind,path:false,property:"담당 부서"},values,{section:2,pages:4});

test("DOCX-531~540 명령 ID와 필드 코드 재해석",()=>{
  assert.deepEqual(kinds.map(k=>fields[k][1]),Array.from({length:10},(_,i)=>"docx."+(531+i)));
  for(const kind of kinds) {
    const instruction=resolve(kind).instruction;
    assert.equal(codeOf(parseCode(" "+instruction+" ")),instruction);
  }
});
test("DOCX-531 문서 속성의 인용과 중복 및 필드 코드 혼입 방지",()=>{
  assert.equal(resolve("DOCPROPERTY").value,"기획팀");
  for(const property of ["",'"','A\\B',"A\nB"]) assert.throws(()=>codeOf({kind:"DOCPROPERTY",property}));
  assert.throws(()=>resolveField(parseCode('DOCPROPERTY "담당 부서"'),{properties:[...values.properties,...values.properties]},{}));
});
test("DOCX-532 파일 경로 옵션과 이름 분리",()=>{
  assert.equal(documentName("C:\\가상\\공고.docx"),"공고.docx");
  assert.equal(documentName("/example/Notice.DOCX"),"Notice.DOCX");
  assert.equal(resolve("FILENAME").value,"안내.docx");
  assert.equal(parseCode("filename \\p").path,true);
  assert.equal(resolveField(parseCode("FILENAME \\p"),values,{}).value,"안내.docx");
});
test("DOCX-533~535 작성자, 제목, 주제와 지원하지 않는 필드 보호",()=>{
  assert.deepEqual(["AUTHOR","TITLE","SUBJECT"].map(k=>resolve(k).value),["작성팀","공고","연간 계획"]);
  for(const code of ['AUTHOR "Kim"','TITLE \\* Upper','DOCPROPERTY "Key" \\* Upper',"PAGE","DDE","SAVEDATE \\@ dd"])
    assert.equal(parseCode(code),undefined);
});
test("DOCX-536~538 기록 날짜, 윤일, 시간대 및 인쇄 기록 없음",()=>{
  assert.equal(resolve("SAVEDATE").value,"2025-01-03");
  assert.equal(resolve("CREATEDATE").value,"2025-01-02");
  assert.equal(resolve("PRINTDATE").value,"");
  assert.equal(metadataDate("2024-02-29"),"2024-02-29");
  assert.throws(()=>metadataDate("2025-02-29"));
});
test("DOCX-539~540 구역이 공유하는 쪽, 중복 블록 및 누락된 쪽",()=>{
  const pages=[{page:0,sections:[1,1]},{page:1,sections:[1,2]},{page:2,sections:[2]}];
  assert.deepEqual(pageCounts(2,3,pages),[2,2]);
  assert.deepEqual(pageCounts(2,4,pages),[]);
  assert.deepEqual(pageCounts(2,2,[pages[0],pages[0]]),[]);
  assert.equal(resolve("SECTION").value,"2");
  assert.equal(resolve("SECTIONPAGES").value,"4");
  assert.throws(()=>resolveField(parseCode("SECTIONPAGES"),values,{section:1}));
});
