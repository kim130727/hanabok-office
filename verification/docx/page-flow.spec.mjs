import {PDFDocument} from "pdf-lib";
import {test,expect} from "@playwright/test";
import {strFromU8,strToU8,zipSync,unzipSync} from "fflate";
import {readFile} from "node:fs/promises";
import {pictureFixture} from "./picture-fixture.mjs";

const run=content=>'<w:r><w:rPr><w:sz w:val="24"/></w:rPr>'+content+'</w:r>';
const t=s=>'<w:t xml:space="preserve">'+s+'</w:t>';
const para=content=>'<w:p>'+run(content)+'</w:p>';
const word="AbcdefghijklmnopqrstuvXYZ".repeat(4);
const url="https://example.org/news/long/path?q="+"ABCD".repeat(13);
const flow=para(t(word))+'<w:p><w:hyperlink r:id="rIdFlow">'+run(t(url))+'</w:hyperlink></w:p>'+
  para(t("ABCDEFGHIJKLMN A\u00a0BBBB"))+para(t("ABCDEFGHIJKLMN A")+"<w:noBreakHyphen/>"+t("BBBB"))+
  para(t("ABCDEFGHIJKLMNOP")+"<w:softHyphen/>"+t("tested"))+para(t("가나다라마바사아자차카타는 어렵다"));
async function setup(page) {
  const ctx=await pictureFixture(page,"인쇄 상세","PDF 생성");
  const {parts,body,load}=ctx;
  const raw=strFromU8(parts[body]);
  const rel="word/_rels/document.xml.rels";
  parts[rel]=strToU8(strFromU8(parts[rel]).replace("</Relationships>",
    '<Relationship Id="rIdFlow" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="'+url+'" TargetMode="External"/></Relationships>'));
  function make(content,width=2600,height=9000) {
    const section='<w:sectPr><w:pgSz w:w="'+(width+1440)+'" w:h="'+(height+1440)+'"/><w:pgMar w:left="720" w:right="720" w:top="720" w:bottom="720" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>';
    const xml=raw.replace(/<w:body>[\s\S]*?<\/w:body>/,"<w:body>"+content+section+"</w:body>");
    return zipSync({...parts,[body]:strToU8(xml)});
  }
  async function output() {
    const {button,pane,save}=ctx;
    await button("파일").click();
    await button("인쇄·PDF").click();
    await pane.evaluate(d=>{
      // Record the temporary viewer before the PDF job releases its canvas.
      const observer=new MutationObserver(()=>{
        for(const block of d.querySelectorAll(".layout-page-content > [data-block-id]")) {
          const runs=[...block.querySelectorAll(".layout-run-text")].map(r=>r.textContent);
          if (runs.length) d.dataset[block.dataset.blockId.split(":").at(-1)]=JSON.stringify(runs);
        }
      });
      observer.observe(d,{childList:true,subtree:true});
    });
    await save.click();
    const link=pane.getByRole("link",{name:"PDF 다운로드"});
    await expect(link.or(pane.getByRole("alert"))).toBeVisible({timeout:50000});
    expect(await pane.getByRole("alert").allTextContents()).toEqual([]);
    const event=page.waitForEvent("download");
    await link.click();
    const pdf=await PDFDocument.load(await readFile(await (await event).path()));
    const captured=await pane.evaluate(d=>({...d.dataset}));
    await page.keyboard.press("Escape");
    return {pdf,captured};
  }
  return {...ctx,raw,make,output,rel};
}

test("DOCX-661~666 좁은 본문의 단어·URL과 비분리 기호, 소프트 하이픈과 조사",async({page})=>{
  const {load,make,output,errors}=await setup(page);
  await load(make(flow));
  const block=i=>page.locator('[data-block-id="body:p'+i+'"] .layout-run-text');
  for (const [i,value] of [word,url].entries()) {
    const lines=await block(i).allTextContents();
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join("")).toBe(value);
    expect(await block(i).evaluateAll(rs=>rs.every(r=>parseFloat(r.style.width)<=2600/15+1))).toBe(true);
  }
  expect((await block(2).allTextContents()).at(-1)).toBe("A\u00a0BBBB");
  expect((await block(3).allTextContents()).at(-1)).toBe("A\u2011BBBB");
  expect(await block(4).allTextContents()).toEqual(["ABCDEFGHIJKLMNOP\u00ad","tested"]);
  const {pdf,captured}=await output();
  expect(pdf.getPageCount()).toBe(1);
  expect(JSON.parse(captured.p5).at(-1)).toBe("타\u2060는 어렵다");
  expect((await block(5).allTextContents()).join("")).toBe("가나다라마바사아자차카타는 어렵다");
  expect(errors).toEqual([]);
});

test("DOCX-667 인라인 그림 높이와 뒤 문단 간격",async({page})=>{
  const {load,make,output,raw,errors}=await setup(page);
  const drawing=raw.match(/<w:drawing>[\s\S]*?<\/w:drawing>/)[0];
  const p='<w:p><w:pPr><w:spacing w:line="160" w:lineRule="atLeast"/></w:pPr>'+run(drawing)+'</w:p>';
  await load(make(para(t("그림 앞"))+p+para(t("그림 뒤")),4600));
  const image=page.locator(".layout-run-image").first();
  await expect(image).toBeAttached();
  const rect=await image.boundingBox();
  const next=await page.locator('[data-block-id="body:p2"] .layout-run-text').first().boundingBox();
  expect(rect.height).toBeGreaterThan(60);
  expect(next.y).toBeGreaterThanOrEqual(rect.y+rect.height-1);
  expect((await output()).pdf.getPageCount()).toBe(1);
  expect(errors).toEqual([]);
});

const table='<w:tbl><w:tblPr><w:tblW w:w="2200" w:type="dxa"/></w:tblPr><w:tblGrid><w:gridCol w:w="2200"/></w:tblGrid>'+
  '<w:tr><w:trPr><w:trHeight w:val="2900" w:hRule="exact"/></w:trPr><w:tc><w:tcPr><w:tcW w:w="2200" w:type="dxa"/></w:tcPr>'+
  para(t("표의 끝"))+'</w:tc></w:tr></w:tbl>';
test("DOCX-668,670 표 다음 빈 문단으로 생기는 끝 쪽과 의도한 빈 쪽 구분",async({page})=>{
  const {load,make,output,errors}=await setup(page);
  await load(make(table+"<w:p/>",3600,3000));
  expect((await output()).pdf.getPageCount()).toBe(1);
  await load(make(table+'<w:p><w:pPr><w:pageBreakBefore/></w:pPr></w:p>',3600,5000));
  expect((await output()).pdf.getPageCount()).toBe(2);
  expect(errors).toEqual([]);
});

test("DOCX-669 구역 마지막 문단의 물리 쪽 수, 필드 사본과 재열기",async({page})=>{
  const {load,make,button,body,errors,rel}=await setup(page);
  const end='<w:p><w:pPr><w:pageBreakBefore/><w:sectPr><w:type w:val="nextPage"/><w:pgSz w:w="6000" w:h="11000"/>'+
    '<w:pgMar w:left="720" w:right="720" w:top="720" w:bottom="720"/></w:sectPr></w:pPr>'+run(t("구역 마지막"))+'</w:p>';
  const original=make(flow+end+para(t("새 구역")));
  await load(original);
  await button("삽입").click();
  await button("문서 정보").press("Enter");
  const dialog=page.getByRole("dialog",{name:"문서 정보 필드"});
  await dialog.getByLabel("필드 종류",{exact:true}).selectOption("SECTIONPAGES");
  await dialog.getByLabel("삽입 문단 끝",{exact:true}).selectOption("6");
  const event=page.waitForEvent("download");
  await button("필드 사본 저장").click();
  const saved=await readFile(await (await event).path());
  const files=unzipSync(saved),xml=strFromU8(files[body]);
  expect(xml).toMatch(/SECTIONPAGES [^>]*><w:r><w:t[^>]*>2<\/w:t>/);
  expect(xml).not.toContain("\u2060");
  expect(xml).toContain(word);
  expect(strFromU8(files[rel])).toContain(url);
  await load(saved);
  const value=i=>page.locator('[data-block-id="body:p'+i+'"] .layout-run-text').allTextContents().then(parts=>parts.join(""));
  expect(await value(1)).toBe(url);
  expect(await value(2)).toContain("A\u00a0BBBB");
  expect(await value(3)).toContain("A\u2011BBBB");
  expect(await value(4)).toBe("ABCDEFGHIJKLMNOP\u00adtested");
  expect(errors).toEqual([]);
});
