import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";

const {actions,checkFile,checkName,checkRange,emailTarget,fieldTarget,replaceRuns}=
  await importTsModule("src/adapters/office/docxReferences.ts");

test("DOCX-521~530 열 가지 작업을 표시 문구와 독립적인 명령으로 연결",()=>{
  assert.deepEqual(Object.values(actions).map(a=>a[1]),Array.from({length:10},(_,i)=>"docx."+(521+i)));
});
test("DOCX-521~522 단일 주소와 파일 경로 제한",()=>{
  assert.equal(emailTarget("a.b+tag@example.org"),"mailto:a.b+tag@example.org");
  for(const bad of ["x@y","a..b@example.org","a@-example.org","a@example.com?bcc=x","a%0a@x.org","a@b.org\r\n","a@b.org,c@d.org"])
    assert.throws(()=>emailTarget(bad));
  for(const value of ["file:///document.docx","C:\\file.docx","\\\\host\\file","../file","javascript:alert(0)"])
    assert.match(checkFile(value),/차단/);
});
test("DOCX-523~525 한글 이름·중복·길이 제한과 필드 대상만 바꾸기",()=>{
  checkName("안내_2",[]);
  for(const name of ["2안내","A B","Index","A".repeat(41),""]) assert.throws(()=>checkName(name,["INDEX"]));
  assert.equal(fieldTarget(' HYPERLINK \\l "One" ').replace("Two"),' HYPERLINK \\l "Two" ');
  assert.equal(fieldTarget(' REF "One" \\h \\* MERGEFORMAT ').replace("Two"),' REF "Two" \\h \\* MERGEFORMAT ');
  assert.equal(fieldTarget(' HYPERLINK "https://example.org" '),undefined);
});
test("DOCX-526 중첩과 독립 범위 허용, 교차와 역방향 거부",()=>{
  const ranges=[{start:2,end:6}];
  for(const [a,b] of [[1,7],[3,4],[7,8]]) checkRange(a,b,ranges);
  for(const [a,b] of [[0,4],[3,7],[4,1]]) assert.throws(()=>checkRange(a,b,ranges));
});
test("DOCX-527~530 분할 필드의 대상·대소문자·스위치 보존",()=>{
  for(const op of ["Ref","PAGEREF","NOTEREF"]) {
    const parts=[" "+op+" 대","상"," \\h "],code=parts.join("");
    const target=fieldTarget(code);
    assert.equal(target.name,"대상");
    assert.equal(target.kind,op.toUpperCase());
    for(const name of ["A","새로운대상"]) assert.equal(replaceRuns(parts,code,target.replace(name)).join("")," "+op+" "+name+" \\h ");
  }
  assert.throws(()=>replaceRuns(["wrong"],"before","after"));
});
