import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {PDFDocument,PDFName,decodePDFRawStream} from "pdf-lib";
import {strFromU8,strToU8,zipSync} from "fflate";
import {pictureFixture} from "./picture-fixture.mjs";

async function setup(page,background=false) {
  const ctx=await pictureFixture(page,"인쇄 상세","PDF 생성");
  const {parts,body,load,button,pane,save}=ctx;
  const xml=strFromU8(parts[body]);
  const floating=xml.match(/<wp:inline[\s\S]*?<\/wp:inline>/)[0].replace(/<wp:inline[^>]*>/,
    '<wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="0" behindDoc="1" locked="0" layoutInCell="1" allowOverlap="1">'+
    '<wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>800000</wp:posOffset></wp:positionH>'+
    '<wp:positionV relativeFrom="page"><wp:posOffset>2000000</wp:posOffset></wp:positionV>')
    .replace("<wp:docPr","<wp:wrapNone/><wp:docPr").replace("</wp:inline>","</wp:anchor>");
  const paragraphs=["첫 문단","둘째 문단","셋째 문단"].map((label,i)=>
    '<w:p>'+(i?'<w:pPr><w:pageBreakBefore/></w:pPr>':'')+
    '<w:r><w:rPr><w:color w:val="'+["0000FF","008000","FF00FF"][i]+'"/><w:sz w:val="50"/></w:rPr><w:t>'+label+'</w:t></w:r>'+
    (i?'':'<w:r><w:rPr><w:vanish/><w:color w:val="FF0000"/><w:sz w:val="50"/></w:rPr><w:t>숨긴 문구</w:t></w:r><w:r><w:commentReference w:id="0"/></w:r>')+
    (background&&!i?'<w:r><w:drawing>'+floating+'</w:drawing></w:r>':'')+'</w:p>').join("");
  parts[body]=strToU8(xml.replace(/<w:body>[\s\S]*?(?=<w:sectPr[ >])/, "<w:body>"+paragraphs));
  const rel="word/_rels/document.xml.rels",types="[Content_Types].xml";
  parts[rel]=strToU8(strFromU8(parts[rel]).replace("</Relationships>",
    '<Relationship Id="rIdPrintComment" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/comments" Target="comments.xml"/></Relationships>'));
  parts[types]=strToU8(strFromU8(parts[types]).replace("</Types>",
    '<Override PartName="/word/comments.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.comments+xml"/></Types>'));
  parts["word/comments.xml"]=strToU8('<w:comments xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:comment w:id="0" w:author="검토자"><w:p><w:r><w:t>첫 문단 주석</w:t></w:r></w:p></w:comment></w:comments>');
  async function open() {
    await load(zipSync(parts));
    await button("파일").click();
    await button("인쇄·PDF").press("Enter");
    await expect(pane).toBeVisible();
    await expect(pane).toContainText("/ 3쪽");
  }
  const link=pane.getByRole("link",{name:"PDF 다운로드"});
  async function pdf() {
    await save.click();
    await expect(link.or(pane.getByRole("alert"))).toBeVisible({timeout:50000});
    expect(await pane.getByRole("alert").allTextContents()).toEqual([]);
    const capture=page.waitForEvent("download");
    await link.click();
    return PDFDocument.load(await readFile(await (await capture).path()));
  }
  return {...ctx,open,pdf,link};
}

function colors(pdf,index) {
  const objects=pdf.getPage(index).node.Resources().lookup(PDFName.of("XObject"));
  return objects.entries().map(([,ref])=>{
    const bytes=decodePDFRawStream(pdf.context.lookup(ref)).decode();
    const colors=new Set();
    for(let i=0;i<bytes.length;i+=3) {
      const r=bytes[i],g=bytes[i+1],b=bytes[i+2];
      if (r>210&&g>120&&g<185&&b<40) colors.add("gold");
      if (r>200&&g<60&&b<60) colors.add("red");
      if (r<60&&g<60&&b>200) colors.add("blue");
      if (r>200&&g<60&&b>200) colors.add("magenta");
      if (r<60&&g>95&&g<170&&b<60) colors.add("green");
    }
    return [...colors].sort();
  });
}

test("DOCX-653~657 범위와 홀짝·역순·두 쪽 모아 찍기 및 360px",async({page},info)=>{
  const {open,pane,field,save,pdf,link,errors}=await setup(page);
  await open();
  await expect(field("전체")).toBeFocused();
  await field("쪽 범위").check();
  await field("출력할 쪽").fill("4");
  await expect(save).toBeDisabled();
  await field("출력할 쪽").fill("1-3, 1");
  await field("홀짝 선택").selectOption("odd");
  await field("역순 출력").check();
  await field("한 장에 두 쪽").check();
  await expect(pane).toContainText("3, 1쪽");
  const out=await pdf();
  expect(out.getPageCount()).toBe(1);
  expect(out.getPage(0).getSize()).toEqual({width:841.89,height:595.28});
  expect(colors(out,0)).toEqual([["magenta"],["blue"]]);
  const path="verification/ribbon-snapshots/"+info.project.name+"/docx-print-detail";
  await pane.screenshot({path:path+".png"});
  await page.setViewportSize({width:360,height:800});
  expect(await pane.evaluate(d=>d.scrollWidth<=d.clientWidth)).toBe(true);
  await pane.screenshot({path:path+"-narrow.png"});
  const url=await link.getAttribute("href");
  await field("홀짝 선택").selectOption("even");
  await expect(link).toHaveCount(0);
  expect(await page.evaluate(url=>fetch(url).then(()=>false,()=>true),url)).toBe(true);
  expect(colors(await pdf(),0)).toEqual([["green"]]);
  expect(errors).toEqual([]);
});

test("DOCX-651~652 선택 문단·현재 쪽, 취소와 단축키",async({page})=>{
  const {open,pane,field,save,button,pdf,link,errors}=await setup(page);
  await open();
  await save.click();
  await button("출력 취소").click();
  await expect(pane.getByRole("status")).toContainText("취소했습니다");
  await expect(link).toHaveCount(0);
  await field("선택 문단").check();
  await field("시작 문단").selectOption("1");
  await field("끝 문단").selectOption("0");
  await expect(save).toBeDisabled();
  await field("끝 문단").selectOption("1");
  await field("주석 포함").check();
  const selected=await pdf();
  expect(selected.getPageCount()).toBe(1);
  expect(colors(selected,0)).toEqual([["green"]]);
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  await button("보기").click();
  await button("PDF / 인쇄").click();
  await expect(pane).toBeVisible();
  await page.keyboard.press("Escape");
  await button("파일").click();
  await button("인쇄·PDF").focus();
  await page.keyboard.press("Control+p");
  await expect(pane).toBeVisible();
  await field("현재 쪽").check();
  const current=await pdf();
  expect(current.getPageCount()).toBe(1);
  expect(colors(current,0)).toEqual([["blue"]]);
  expect(errors).toEqual([]);
});

test("DOCX-658~659 주석 부록과 숨김 텍스트 선택 출력",async({page})=>{
  const {open,pane,field,pdf,errors}=await setup(page);
  await open();
  await field("현재 쪽").check();
  await field("주석 포함").check();
  await field("숨김 텍스트 출력").check();
  const result=await pdf();
  expect(colors(result,0)).toEqual([["blue","red"]]);
  expect(result.getPageCount()).toBe(2);
  await expect(pane.getByRole("status")).toContainText("주석 1개");
  await field("숨김 텍스트 출력").uncheck();
  await field("주석 포함").uncheck();
  const clean=await pdf();
  expect(clean.getPageCount()).toBe(1);
  expect(colors(clean,0)).toEqual([["blue"]]);
  expect(errors).toEqual([]);
});

test("DOCX-660 본문 뒤 배경 그림 선택과 원본 유지",async({page})=>{
  const {open,field,pdf,errors}=await setup(page,true);
  await open();
  await field("현재 쪽").check();
  await expect(field("배경 그림 출력")).toBeChecked();
  expect(colors(await pdf(),0)[0]).toContain("gold");
  await field("배경 그림 출력").uncheck();
  expect(colors(await pdf(),0)).toEqual([["blue"]]);
  await page.keyboard.press("Escape");
  await expect(page.locator(".layout-run-image").first()).toBeAttached();
  expect(errors).toEqual([]);
});

test("DOCX-651~660 보호 문서 출력 차단",async({page})=>{
  const {parts,load,button,pane,errors}=await setup(page);
  const settings="word/settings.xml";
  parts[settings]=strToU8(strFromU8(parts[settings]).replace("<w:defaultTabStop",'<w:documentProtection w:edit="readOnly" w:enforcement="1"/><w:defaultTabStop'));
  await load(zipSync(parts));
  await button("파일").click();
  await expect(button("인쇄·PDF")).toHaveCount(0);
  await page.keyboard.press("Control+p");
  await expect(pane).toHaveCount(0);
  expect(errors).toEqual([]);
});
