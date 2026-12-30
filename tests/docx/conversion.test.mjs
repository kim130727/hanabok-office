import {test} from "node:test";
import assert from "node:assert/strict";
import {importTsModule} from "../../verification/import-ts.mjs";
const {decodeText,simpleRtf,outline,htmlDocument,content,paragraph:p}=await importTsModule("src/adapters/office/docxConversion.ts");
const table=(headers=1)=>({kind:"table",headers,rows:[["분류","값"],["문서","<원본>"]]});
const decode=(list,encoding)=>decodeText(Uint8Array.from(list),encoding);

test("DOCX-694 RTF 유니코드, 탭, 중첩 서식과 이스케이프",()=>{
  assert.equal(simpleRtf("{\\rtf1\\ansi\\uc1 \\u-21504?\\tab {\\b text}\\par \\{ok\\}}"),"가\ttext\n{ok}");
});
test("DOCX-694 미지원 목적지, 잘린 문서, 제어문자와 과도한 중첩 거부",()=>{
  for (const s of ["{\\rtf1\\object data}","{\\rtf1\\field a}","{\\rtf1\\pict 00}","{\\rtf1x",
    "{\\rtf1\\u0?}","{\\rtf1\\bin8 a}","{\\rtf1\\u123}","{\\rtf1}"+"x","{\\rtf1"+"{".repeat(33)+"}".repeat(34)])
    assert.throws(()=>simpleRtf(s));
});
test("DOCX-695 UTF-8, UTF-16 양방향 바이트 순서 및 한국어 인코딩",()=>{
  assert.equal(decode([239,187,191,65,13,10,66,13],"utf-8"),"A\nB\n");
  assert.equal(decode([255,254,0,172],"utf-16le"),"가");
  assert.equal(decode([254,255,172,0],"utf-16be"),"가");
  assert.equal(decode([176,161],"euc-kr"),"가");
});
test("DOCX-695 잘못된 인코딩과 빈 파일, 바이너리 거부",()=>{
  for (const b of [[],[0],[0xc3],[255,254,0,172],[3,4,5]]) assert.throws(()=>decode(b,"utf-8"));
  assert.throws(()=>decodeText(new Uint8Array(1048577),"utf-8"));
});
test("DOCX-697 제목·표 시맨틱 태그와 내보내기 문자 이스케이프",()=>{
  const html=htmlDocument([p("제목",1),p("상세",7),p("<script>\n&"),table()],"</title><script>");
  assert.ok(html.includes("<h1>제목</h1>"));
  assert.ok(html.includes('role="heading" aria-level="7"'));
  assert.ok(html.includes('<thead><tr><th scope="col">분류</th>'));
  assert.ok(html.includes("&lt;script&gt;<br>&amp;"));
  assert.ok(!html.includes("<script>"));
  assert.ok(!htmlDocument([table(0)],"표").includes("<thead>"));
});
test("DOCX-698 첫 제목과 빈 제목, 중간 수준 누락, 상위로 복귀",()=>{
  assert.deepEqual(outline([p("시작",2),p(""),p(" ",3),p("다음",1),p("상세",3)]).map(i=>i.at),[0,2,4]);
});
test("DOCX-699 머리글 표시와 빈 머리글 검사",()=>{
  const empty=table();empty.rows[0][1]=" ";
  assert.deepEqual(outline([table(0),table(),empty]).map(i=>i.at),[0,2]);
});
test("DOCX-700 본문과 표 셀 순서 및 다중 머리글 보존",()=>{
  const blocks=[p("첫째"),table(2),p("끝")];
  assert.deepEqual(blocks.map(content),["첫째","분류 | 값\n문서 | <원본>","끝"]);
  const html=htmlDocument(blocks,"순서");
  assert.ok(html.indexOf("첫째")<html.indexOf("<table>")&&html.indexOf("</table>")<html.indexOf("끝"));
});
