import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";
import {pictureFixture} from "./picture-fixture.mjs";

import {PDFDocument} from "pdf-lib";

const core="docProps/core.xml",custom="docProps/custom.xml";
async function setup(page) {
  const ctx=await pictureFixture(page,"댓글 관리","댓글 사본 저장");
  const {button,load,parts,body,pane,field}=ctx;
  const rel="word/_rels/document.xml.rels",types="[Content_Types].xml",comments="word/comments.xml",ext="word/commentsExtended.xml";
  const data='<w:p><w:r><w:t>첫째</w:t></w:r><w:r><w:rPr><w:b/></w:rPr><w:t>문단입니다</w:t></w:r></w:p>'+
    '<w:p><w:r><w:t>둘째 문단</w:t></w:r></w:p>'+
    '<w:tbl><w:tblPr/><w:tblGrid><w:gridCol w:w="4000"/></w:tblGrid><w:tr><w:tc><w:tcPr/>'+
    '<w:p><w:r><w:t>표 내용</w:t></w:r></w:p></w:tc></w:tr></w:tbl>';
  parts[body]=strToU8(strFromU8(parts[body]).replace("<w:body>","<w:body>"+data));
  function threaded() {
    parts[body]=strToU8(strFromU8(parts[body]).replace('<w:r><w:t>첫째','<w:commentRangeStart w:id="0"/><w:r><w:t>첫째')
      .replace('문단입니다</w:t></w:r>','문단입니다</w:t></w:r><w:commentRangeEnd w:id="0"/><w:r><w:commentReference w:id="0"/></w:r>'));
    parts[comments]=strToU8('<w:comments xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml">'+
      '<w:comment w:id="0" w:author="기존 작성자" w:date="2026-01-02T10:12:15+09:00"><w:p w14:paraId="11111111"><w:r><w:t>검토 요청</w:t></w:r></w:p></w:comment>'+
      '<w:comment w:id="7" w:author="답변자"><w:p w14:paraId="22222222"><w:r><w:t>확인했습니다</w:t></w:r></w:p></w:comment></w:comments>');
    parts["word/commentsIds.xml"]=strToU8('<w16cid:commentsIds xmlns:w16cid="http://schemas.microsoft.com/office/word/2016/wordml/cid"><w16cid:commentId w16cid:paraId="11111111" w16cid:durableId="10001111"/></w16cid:commentsIds>');
    parts[ext]=strToU8('<w15:commentsEx xmlns:w15="http://schemas.microsoft.com/office/word/2012/wordml">'+
      '<w15:commentEx w15:paraId="11111111" w15:done="0"/><w15:commentEx w15:paraId="22222222" w15:paraIdParent="11111111" w15:done="0"/></w15:commentsEx>');
    parts[rel]=strToU8(strFromU8(parts[rel]).replace("</Relationships>",
      '<Relationship Id="rIdCM" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/comments" Target="comments.xml"/>'+
      '<Relationship Id="rIdCMIds" Type="http://schemas.microsoft.com/office/2016/09/relationships/commentsIds" Target="commentsIds.xml"/>'+
      '<Relationship Id="rIdEX" Type="http://schemas.microsoft.com/office/2011/relationships/commentsExtended" Target="commentsExtended.xml"/></Relationships>'));
    parts[types]=strToU8(strFromU8(parts[types]).replace("</Types>",
      '<Override PartName="/word/comments.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.comments+xml"/>'+
      '<Override PartName="/word/commentsIds.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.commentsIds+xml"/>'+
      '<Override PartName="/word/commentsExtended.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.commentsExtended+xml"/></Types>'));
    return zipSync(parts);
  }
  async function open(bytes) {
    if (bytes) {await load(bytes);await button("검토").click();}
    await button("댓글 관리").press("Enter");
    await expect(pane).toBeVisible();
  }
  async function download(label="댓글 사본 저장") {
    const event=page.waitForEvent("download",{timeout:24000});
    await button(label).click();
    const bytes=await readFile(await (await event).path());
    if (label==="인쇄용 PDF") return (await PDFDocument.load(bytes)).getPageCount();
    expect(inspectOoxmlPackage(bytes,"docx").errors).toEqual([]);
    await expect(pane).toHaveCount(0);
    const files=unzipSync(bytes);
    for(const k of [core,custom,"word/media/wrap.png","word/styles.xml","word/settings.xml","word/footnotes.xml",
      ...(parts[ext]?[types,rel,ext,"word/commentsIds.xml"]:[])])
      expect(Buffer.from(files[k]).equals(Buffer.from(parts[k])),k).toBe(true);
    return {bytes,xml:strFromU8(files[body]),comments:strFromU8(files[comments]),files};
  }
  async function draft(mode,start,end) {
    await button("새 댓글").click();
    await field("댓글 위치").selectOption(mode);
    if (mode==="multi") await field("끝 문단").selectOption("1");
    if (mode!=="cell") await field("시작 위치").fill(String(start));
    if (end!==undefined) await field("끝 위치").fill(String(end));
    await field("작성자").fill("새 작성자");
    await field("댓글 내용").fill("표현을 확인해 주세요.");
  }
  return {...ctx,open,download,draft,threaded,fixture:zipSync(parts)};
}

test("DOCX-591,597~598 삽입점과 작성 시각, 댓글 파일 신설",async({page})=>{
  const {open,fixture,pane,field,draft,download,errors}=await setup(page);
  await open(fixture);
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  await open();
  await draft("point",3);
  const {xml,bytes,comments}=await download();
  expect(xml).toContain('w:commentReference w:id="1"');
  expect(xml).not.toContain("commentRangeStart");
  expect(comments).toMatch(/w:author="새 작성자" w:date="\d{4}-\d\d-\d\dT[^"]+Z"/);
  await open(bytes);
  await expect(field("댓글 목록").locator("option")).toHaveCount(1);
  await expect(pane).toContainText("3자 뒤 (삽입점)");
  expect(errors).toEqual([]);
});

test("DOCX-592,595~598,600 중첩 댓글과 답글, 대상 글자 삭제 후 보존",async({page},info)=>{
  const {open,pane,field,threaded,draft,download,errors}=await setup(page);
  await open(threaded());
  await expect(pane).toContainText("2026-01-02T10:12:15+09:00");
  await draft("range",1,4);
  await expect(field("댓글 대상")).toHaveText("째문단");
  const {bytes,xml,comments}=await download();
  expect(comments).toContain('w:author="기존 작성자"');
  expect(xml).toContain('w:commentRangeStart w:id="1"');
  await open(bytes);
  await field("겹친 댓글").selectOption("1");
  await expect(pane).toContainText("#0 답글");
  await field("겹친 댓글").selectOption("2");
  await expect(pane).toContainText("째문단");
  const path="verification/ribbon-snapshots/"+info.project.name+"/docx-comments";
  await pane.screenshot({path:path+".png"});
  await page.setViewportSize({width:360,height:800});
  expect(await pane.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
  await pane.screenshot({path:path+"-narrow.png"});
  await field("사본에서 대상 글자만 삭제하고 댓글 유지").check();
  const next=await download("글자를 삭제한 사본 저장");
  expect(next.comments).toBe(comments);
  expect(next.xml).not.toContain('w:commentRangeStart w:id="1"');
  expect(next.xml).toContain('w:commentReference w:id="1"');
  expect(next.xml).toContain("<w:b/>");
  await page.setViewportSize({width:1280,height:820});
  await open(next.bytes);
  await expect(pane).toContainText("첫입니다");
  await field("댓글 목록").selectOption("2");
  await expect(pane).toContainText("1자 뒤 (삽입점)");
  expect(errors).toEqual([]);
});

test("DOCX-593~594 문단 경계와 표 셀 안의 범위",async({page})=>{
  const {open,fixture,pane,field,draft,download,errors}=await setup(page);
  await open(fixture);
  await draft("multi",2,2);
  await expect(field("댓글 대상")).toHaveText("문단입니다\n둘째");
  const first=await download();
  expect(first.xml).toMatch(/commentRangeStart[^]*?<\/w:p><w:p>[^]*?commentRangeEnd/);
  await open(first.bytes);
  await expect(pane).toContainText("문단 2 · 2자 뒤");
  await draft("cell");
  await expect(field("댓글 대상")).toHaveText("표 내용");
  const next=await download();
  expect(next.xml).toMatch(/<w:tc><w:tcPr\/><w:p><w:commentRangeStart w:id="2"\/>[^]*?w:commentReference w:id="2"/);
  await open(next.bytes);
  await field("댓글 목록").selectOption("1");
  await expect(pane).toContainText("표 1 · 1행 1열");
  expect(errors).toEqual([]);
});

test("DOCX-599 인쇄용 PDF의 본문 전용과 선택한 댓글 부록",async({page})=>{
  const {open,threaded,pane,field,button,download,errors}=await setup(page);
  await open(threaded());
  await pane.getByRole("button",{name:"인쇄",exact:true}).click();
  const count=await download("인쇄용 PDF");
  await field("인쇄할 댓글").selectOption("selected");
  await expect(button("인쇄용 PDF")).toBeDisabled();
  await pane.getByRole("checkbox").first().check();
  await expect(pane).toContainText("댓글 1건");
  expect(await download("인쇄용 PDF")).toBe(count+1);
  expect(errors).toEqual([]);
});
