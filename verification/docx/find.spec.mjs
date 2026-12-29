import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";
import {pictureFixture} from "./picture-fixture.mjs";

async function setup(page) {
  const ctx=await pictureFixture(page,"상세 찾기 및 바꾸기","모두 바꾸기");
  const {parts,body,load,pane,button,field}=ctx;
  const rel="word/_rels/document.xml.rels",types="[Content_Types].xml";
  const hdr="word/header1.xml",note="word/footnotes.xml";
  function replace(path,from,to) {parts[path]=strToU8(strFromU8(parts[path]).replace(from,to));}
  replace(rel,"</Relationships>",'<Relationship Id="rIdSearch" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/></Relationships>');
  replace(types,"</Types>",'<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/></Types>');
  replace(body,"<w:sectPr>",'<w:sectPr><w:headerReference w:type="default" r:id="rIdSearch"/>');
  parts[hdr]=strToU8('<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:r><w:t>표제 Nano</w:t></w:r></w:p></w:hdr>');
  replace(note,"</w:footnotes>",'<w:footnote w:id="1"><w:p><w:r><w:footnoteRef/></w:r><w:r><w:t>보충 Nano</w:t></w:r></w:p></w:footnote></w:footnotes>');
  const data='<w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Na</w:t></w:r><w:r><w:rPr><w:i/></w:rPr><w:t>no nano</w:t><w:tab/><w:t>NanoX</w:t></w:r></w:p>'+
    '<w:p><w:r><w:rPr><w:b/></w:rPr><w:t>Nano</w:t></w:r></w:p>'+
    '<w:p><w:r><w:footnoteReference w:id="1"/></w:r></w:p>'+
    '<w:p><w:fldSimple w:instr=" TITLE "><w:r><w:t>Nano</w:t></w:r></w:fldSimple></w:p>';
  replace(body,"<w:body>","<w:body>"+data);
  const fixture=zipSync(parts);
  const pick=name=>pane.getByRole("button",{name,exact:true});
  async function open(bytes) {
    if (bytes) await load(bytes);
    await button("상세 찾기").press("Enter");
    await expect(field("찾을 내용")).toBeFocused();
  }
  async function download(name="모두 바꾸기") {
    const capture=page.waitForEvent("download");
    await pick(name).click();
    const bytes=await readFile(await (await capture).path());
    expect(inspectOoxmlPackage(bytes,"docx").errors).toEqual([]);
    await expect(pane).toHaveCount(0);
    const out=unzipSync(bytes),xml=strFromU8(out[body]);
    for (const key of [hdr,note,rel,types,"word/media/wrap.png","word/settings.xml","docProps/core.xml"])
      expect(Buffer.from(out[key]).equals(Buffer.from(parts[key])),key).toBe(true);
    expect(xml).toContain('w:instr=" TITLE "><w:r><w:t>Nano</w:t>');
    return {bytes,xml};
  }
  return {...ctx,open,fixture,pick,download,term:field("찾을 내용"),status:pane.getByRole("status")};
}

test("DOCX-681~686 조건 조합, 특수 기호, 현재 탭 치환 및 재열기",async({page})=>{
  const {open,fixture,field,pane,pick,term,status,download,errors}=await setup(page);
  await open(fixture);
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  await open();
  await term.fill("Nano");
  await expect(status).toContainText("1 / 4건");
  await field("대소문자 구분").check();
  await expect(status).toContainText("1 / 3건");
  await field("단어 전체").check();
  await expect(status).toContainText("1 / 2건");
  await field("직접 서식").selectOption("b");
  await expect(status).toContainText("1 / 1건 · 2문단");
  await field("직접 서식").selectOption("any");
  await field("단어 전체").uncheck();
  await field("와일드카드").check();
  await term.fill("N?no*");
  await expect(status).toContainText("1 / 3건");
  await term.fill("Nano");
  await pick("문단 기호 ^p").click();
  await expect(pane.locator("mark")).toHaveText("Nano¶");
  await expect(pick("모두 바꾸기")).toBeDisabled();
  await term.fill("");
  await pick("탭 ^t").click();
  await expect(pane.locator("mark")).toHaveText("→");
  await field("바꿀 내용").fill(" / ");
  const result=await download("현재 바꾸기");
  expect(result.xml).toContain('<w:t xml:space="preserve"> / </w:t>');
  await open(result.bytes);
  await term.fill("nano / NanoX");
  await expect(status).toContainText("1 / 1건");
  expect(errors).toEqual([]);
});

test("DOCX-687 선택한 글자만 바꾸기와 다른 런의 서식 유지",async({page})=>{
  const {open,fixture,term,field,pane,download,errors}=await setup(page);
  await open(fixture);
  await term.fill("nano");
  await field("선택 영역만").check();
  await field("본문 문단").selectOption("0");
  await expect(pane).toContainText("본문 3건 삭제 예정");
  const text=field("선택할 본문");
  await text.focus();
  await text.evaluate(t=>t.setSelectionRange(0,0));
  for (let i=0;i<4;i++) await page.keyboard.press("Shift+ArrowRight");
  expect(await text.evaluate(t=>[t.selectionStart,t.selectionEnd])).toEqual([0,4]);
  await expect(pane).toContainText("본문 1건 삭제 예정");
  await field("바꿀 내용").fill("작은");
  await expect(pane).toContainText("본문 1건 변경 예정");
  const result=await download();
  expect(result.xml).toContain('<w:b/></w:rPr><w:t xml:space="preserve">작은</w:t>');
  expect(result.xml).toContain('<w:i/></w:rPr><w:t xml:space="preserve"> nano</w:t><w:tab/><w:t>NanoX</w:t>');
  expect(errors).toEqual([]);
});

test("DOCX-688~690 머리글·각주 검색, 변경 개수와 사본 재열기",async({page},info)=>{
  const {open,fixture,term,field,pane,pick,status,download,errors}=await setup(page);
  await open(fixture);
  await term.fill("Nano");
  await field("단어 전체").check();
  await field("머리글").check();
  await expect(status).toContainText("1 / 4건");
  await field("각주").check();
  await field("바꿀 내용").fill("문서");
  await expect(pane).toContainText("본문 3건 변경 예정");
  await expect(status).toContainText("1 / 5건");
  await term.press("Shift+Enter");
  await expect(status).toContainText(/5 \/ 5건 · (머리글|각주)/);
  await expect(pick("현재 바꾸기")).toBeDisabled();
  await pick("다음 결과").click();
  await expect(status).toContainText("1 / 5건");
  const path="verification/ribbon-snapshots/"+info.project.name+"/docx-find";
  await pane.screenshot({path:path+".png"});
  await page.setViewportSize({width:360,height:800});
  expect(await pane.evaluate(d=>d.scrollWidth<=d.clientWidth&&d.querySelector("footer").getBoundingClientRect().bottom<=innerHeight+1)).toBe(true);
  await pane.screenshot({path:path+"-narrow.png"});
  const result=await download();
  expect(result.xml.match(/문서<\/w:t>/g)?.length).toBeGreaterThanOrEqual(3);
  await page.setViewportSize({width:1440,height:900});
  await open(result.bytes);
  await term.fill("Nano");
  await field("단어 전체").check();
  await expect(status).toContainText("일치 항목 없음");
  await field("머리글").check();
  await field("각주").check();
  await expect(status).toContainText("1 / 2건");
  await expect(pick("모두 바꾸기")).toBeDisabled();
  expect(errors).toEqual([]);
});

test("DOCX-681~690 보호 문서 상세 바꾸기 차단",async({page})=>{
  const {parts,load,button,errors}=await setup(page);
  const settings="word/settings.xml";
  parts[settings]=strToU8(strFromU8(parts[settings]).replace("<w:defaultTabStop",'<w:documentProtection w:edit="readOnly" w:enforcement="1"/><w:defaultTabStop'));
  await load(zipSync(parts));
  await expect(button("상세 찾기")).toBeDisabled();
  expect(errors).toEqual([]);
});
