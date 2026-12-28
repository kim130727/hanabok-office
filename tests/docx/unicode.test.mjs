import test from "node:test";
import assert from "node:assert/strict";
import { zipSync, strToU8 } from "fflate";
import { importTsModule } from "../../verification/import-ts.mjs";

const {docxDeletionRange, computeDocxStatsFromXml, exportDocxToPlainText} =
  await importTsModule("src/adapters/office/docxStats.ts");

test("DOCX-251~257 보이는 한 글자의 UTF-16 경계와 부분 선택 확장", () => {
  for (const glyph of ["한","👩‍💻","👍🏽","𠀋","e\u0301","👨‍👩‍👧‍👦"]) {
    const text = "한A" + glyph + "B";
    const expected = {from:2,to:2+glyph.length};
    assert.deepEqual(docxDeletionRange(text,2,2,false),expected);
    assert.deepEqual(docxDeletionRange(text,expected.to,expected.to,true),expected);
    assert.deepEqual(docxDeletionRange(text,3,expected.to,false),expected);
    assert.equal(docxDeletionRange(text,2,expected.to,true),null);
  }
  assert.equal(docxDeletionRange("한A",1,1,true),null);
  assert.equal(docxDeletionRange("한A",0,0,true),null);
  assert.equal(docxDeletionRange("한A",2,2,false),null);
  assert.equal(docxDeletionRange("한A",2,1,false),null);
});

test("DOCX-251~260 런 경계, 문자 참조, 탭과 문단 끝 공백을 보존한다", async () => {
  const xml = '<w:p><w:pPr><w:tabs><w:tab w:pos="720"/></w:tabs></w:pPr>' +
    '<w:r><w:t>한하</w:t></w:r><w:r><w:t>ᆫ👩‍💻👍🏽&#x2000B;e&#769;A</w:t><w:tab/>' +
    '<w:t xml:space="preserve">B  C   </w:t><w:br/><w:t>&amp;lt;</w:t></w:r></w:p>' +
    '<w:p/><w:p><w:r><w:t xml:space="preserve">  </w:t></w:r></w:p>';
  const doc = zipSync({"word/document.xml":strToU8(xml)});
  assert.equal(await exportDocxToPlainText(doc),"한한👩‍💻👍🏽𠀋e\u0301A\tB  C   \n&lt;\n\n  \n");
  assert.deepEqual(computeDocxStatsFromXml(xml),{paragraphs:2,words:4,charsWithSpaces:21,charsWithoutSpaces:13});
});
