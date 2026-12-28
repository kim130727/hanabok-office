import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";

const {createDocxIme,locate,patchStoryXml}=await importTsModule("src/adapters/office/docxIme.ts");

test("DOCX-261~267 조합 소유권과 중복 버전 처리",()=>{
  const session=createDocxIme();
  const a={},b={};
  session.start(a);
  assert.equal(session.active(),true);
  session.start(b);
  assert.equal(session.finish(a),false);
  assert.equal(session.active(),true);
  assert.equal(session.finish(b),true);
  assert.equal(session.finish(b),false);
  assert.equal(session.active(),false);
  assert.equal(session.changed("a"),true);
  assert.equal(session.changed("a"),false);
  assert.equal(session.changed("b"),true);
});

test("DOCX-268~270 표 셀과 본문 보존, 위치가 다른 텍스트 상자와 머리글 분리",()=>{
  const doc="word/document.xml",header="word/header1.xml";
  const box='<w:txbxContent><w:p><w:r><w:t>문구</w:t></w:r></w:p></w:txbxContent>';
  const body='<w:tc><w:p><w:r><w:t>문구</w:t></w:r></w:p></w:tc>';
  const xml=body+box+box;
  const fields=locate(doc,xml);
  assert.deepEqual(fields.map(f=>f.box),[1,2]);
  const changes=new Map([[fields[1]," 한 & <글> "]]);
  assert.equal(patchStoryXml(doc,xml,changes),body+box+box.replace("<w:t>문구",'<w:t xml:space="preserve"> 한 &amp; &lt;글&gt; '));
  assert.equal(patchStoryXml(header,body,changes),body);
  assert.throws(()=>patchStoryXml(doc,body+box,changes),/변경/);
  const [field]=locate(header,body);
  assert.throws(()=>patchStoryXml(header,body,new Map([[field,"\ud800"]])),/문자/);
  assert.equal(locate(header,"<w:fldChar/>"+body).length,0);
  assert.equal(locate(header,"<w:sdt>"+body+"</w:sdt>").length,0);
  assert.equal(locate(doc,"<mc:AlternateContent>"+box+"</mc:AlternateContent>").length,0);
});
