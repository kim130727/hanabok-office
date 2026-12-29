import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";
import {pictureFixture} from "./picture-fixture.mjs";

const core="docProps/core.xml",custom="docProps/custom.xml";
async function setup(page) {
  const ctx=await pictureFixture(page,"각주와 미주","사본 저장");
  const {parts,body,pane,save,button,load,field}=ctx;
  const rel="word/_rels/document.xml.rels",foot="word/footnotes.xml",end="word/endnotes.xml";
  const data='<w:p><w:r><w:t>설명 문단</w:t></w:r><w:r><w:footnoteReference w:id="4"/></w:r></w:p>'+
    '<w:p><w:r><w:t>문서 끝 참조</w:t></w:r><w:r><w:endnoteReference w:id="6"/></w:r></w:p>';
  parts[body]=strToU8(strFromU8(parts[body]).replace("<w:body>","<w:body>"+data));
  for (const [kind,id,value] of [["footnote",4,"긴 각주의 문단이 다음 쪽까지 이어집니다. ".repeat(180)],["endnote",6,"미주 설명"]]) {
    const name="word/"+kind+"s.xml";
    const note='<w:'+kind+' w:id="'+id+'"><w:p><w:pPr><w:keepLines/></w:pPr><w:r><w:'+kind+'Ref/></w:r>'+
      '<w:r><w:t>'+value+'</w:t></w:r></w:p></w:'+kind+'>';
    const last="</w:"+kind+"s>";
    parts[name]=strToU8(strFromU8(parts[name]).replace(last,note+last));
  }
  async function open(bytes) {
    if(bytes) {await load(bytes);await button("삽입").click();}
    await button("목차 옵션").press("ArrowDown");
    await button("각주와 미주").press("Enter");
    await expect(pane).toBeVisible();
    await expect(field("주석 종류")).toBeFocused();
  }
  async function download() {
    await expect(save).toBeEnabled();
    const event=page.waitForEvent("download");
    await save.click();
    const bytes=await readFile(await (await event).path());
    expect(inspectOoxmlPackage(bytes,"docx").errors).toEqual([]);
    await expect(pane).toHaveCount(0);
    const files=unzipSync(bytes),xml=strFromU8(files[body]);
    for(const k of [core,custom,rel,"word/media/wrap.png","word/styles.xml","[Content_Types].xml"])
      expect(Buffer.from(files[k]).equals(Buffer.from(parts[k])),k).toBe(true);
    return {bytes,xml,files,settings:strFromU8(files["word/settings.xml"]),notes:strFromU8(files[foot]),ends:strFromU8(files[end])};
  }
  return {...ctx,open,download,foot,end,fixture:zipSync(parts)};
}

test("DOCX-571~576,579 각주 구분선과 기호 저장, 자동 번호 복원",async({page},info)=>{
  const {fixture,pane,field,open,download,errors,save,end,parts}=await setup(page);
  await open(fixture);
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  await open();
  await field("시작 번호").fill("0");
  await expect(save).toBeDisabled();
  await field("시작 번호").fill("5");
  await field("구분선").selectOption("text");
  await field("구분선 문구").fill("── 주석 ──");
  await field("연속 구분선").selectOption("native");
  await field("이어짐 안내").selectOption("text");
  await field("이어짐 안내 문구").fill("다음 쪽에 계속");
  await field("참조 위치").selectOption("superscript");
  await field("각주 기호").selectOption("custom");
  await expect(save).toBeDisabled();
  await field("사용자 기호").fill("※");
  await field("긴 각주 문단").selectOption("allow");
  await field("각주 배치").selectOption("beneathText");
  const path="verification/ribbon-snapshots/"+info.project.name+"/docx-notes";
  await pane.screenshot({path:path+".png"});
  await page.setViewportSize({width:360,height:800});
  expect(await pane.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
  await pane.screenshot({path:path+"-narrow.png"});
  const {bytes,xml,files,settings,notes}=await download();
  expect(files[end]).toEqual(parts[end]);
  expect(xml).toContain('w:vertAlign w:val="superscript"');
  expect(xml).toContain('w:customMarkFollows="1"/><w:t>※</w:t>');
  expect(notes).toContain("<w:t>※</w:t>");
  expect(notes).toContain('w:keepLines w:val="0"');
  expect(notes).toContain("── 주석 ──");
  expect(notes).toContain("<w:continuationSeparator/>");
  expect(notes).toContain("다음 쪽에 계속");
  expect(notes).toContain('w:type="continuationNotice" w:id="1"');
  expect(settings).toContain('w:footnote w:id="1"');
  expect(settings).toContain('w:numStart w:val="5"');
  expect(settings).toContain('w:pos w:val="beneathText"');
  await page.setViewportSize({width:1280,height:820});
  await open(bytes);
  await expect(field("시작 번호")).toHaveAttribute("placeholder",/5/);
  await expect(field("각주 기호")).toContainText("※");
  await field("각주 기호").selectOption("auto");
  const next=await download();
  expect(next.xml).not.toContain("customMarkFollows");
  expect(next.notes).not.toContain("※");
  expect(next.notes).toContain("<w:footnoteRef/>");
  expect(next.notes).toContain("다음 쪽에 계속");
  expect(errors).toEqual([]);
});

test("DOCX-577~578 미주 시작 번호와 구분선, 각주 원본 보존",async({page})=>{
  const {fixture,field,open,download,errors,parts,foot}=await setup(page);
  await open(fixture);
  await field("주석 종류").selectOption("endnote");
  await field("시작 번호").fill("7");
  await field("구분선").selectOption("none");
  const {bytes,settings,files,ends}=await download();
  expect(Buffer.from(files[foot]).equals(Buffer.from(parts[foot]))).toBe(true);
  expect(settings).toContain('<w:endnotePr><w:numStart w:val="7"/><w:endnote w:id="-1"/>');
  expect(ends).not.toContain("<w:separator/>");
  expect(ends).toContain("미주 설명");
  await open(bytes);
  await field("주석 종류").selectOption("endnote");
  await expect(field("시작 번호")).toHaveAttribute("placeholder",/7/);
  expect(errors).toEqual([]);
});

test("DOCX-579~580 각주가 있는 사본을 다시 조판하고 저장",async({page},info)=>{
  const {fixture,field,pane,open,button,download,errors}=await setup(page);
  await open(fixture);
  await field("긴 각주 문단").selectOption("allow");
  await field("각주 배치").selectOption("pageBottom");
  await button("재조판 보기").click();
  await expect(pane.getByRole("status").first()).toContainText(/재조판 결과 · [1-9]/);
  await expect(pane.locator(".layout-run-text").first()).toBeAttached();
  await expect(pane.locator(".layout-page-mirror").first()).toContainText("설명 문단");
  await expect(pane.getByRole("status").first()).toContainText("이어지는 부분");
  await expect(pane.locator(".layout-page-mirror").nth(1)).toContainText("각주 계속");
  const mirrors=pane.locator(".layout-page-mirror");
  const geometry=await mirrors.first().evaluate(p=>({
    anchor:p.querySelector('[data-block-id="body:p0"] .layout-run-text').getBoundingClientRect().bottom,
    note:p.querySelector(".layout-page-notes").getBoundingClientRect().top
  }));
  expect(geometry.note).toBeGreaterThan(geometry.anchor);
  const rendered=(await mirrors.allTextContents()).join("");
  expect(rendered.match(/긴 각주의 문단/g)).toHaveLength(180);
  await pane.screenshot({path:"verification/ribbon-snapshots/"+info.project.name+"/docx-notes-reflow.png"});
  const {notes,settings,xml}=await download();
  expect(xml).not.toContain("각주 계속");
  expect(xml).not.toContain("긴 각주의 문단");
  expect(notes).toContain('w:widowControl w:val="0"');
  expect(notes.match(/긴 각주의 문단/g)).toHaveLength(180);
  expect(settings).toContain('w:pos w:val="pageBottom"');
  expect(errors).toEqual([]);
});

test("DOCX-571 복합 구분선은 덮어쓰지 않음",async({page})=>{
  const {field,pane,open,save,parts,foot,errors}=await setup(page);
  parts[foot]=strToU8(strFromU8(parts[foot]).replace("</w:p></w:footnote>","</w:p><w:p><w:r><w:t>별도 문단</w:t></w:r></w:p></w:footnote>"));
  await open(zipSync(parts));
  await field("구분선").selectOption("none");
  await save.click();
  await expect(pane.getByRole("alert")).toContainText("여러 문단");
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  expect(errors).toEqual([]);
});
