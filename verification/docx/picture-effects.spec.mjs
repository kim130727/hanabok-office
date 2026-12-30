import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,strToU8,unzipSync,zipSync} from "fflate";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";
import {pictureFixture} from "./picture-fixture.mjs";

async function setup(page) {
  const ctx=await pictureFixture(page,"그림 효과","효과 사본 저장");
  const {parts,body,pane,save,field,button,selectPicture,load}=ctx;
  async function download() {
    const event=page.waitForEvent("download");
    await save.click();
    const bytes=await readFile(await (await event).path());
    expect(inspectOoxmlPackage(bytes,"docx").errors).toEqual([]);
    await expect(pane).toHaveCount(0);
    const files=unzipSync(bytes),xml=strFromU8(files[body]);
    for (const k of ["word/media/wrap.png","word/styles.xml","word/settings.xml"])
      expect(Buffer.from(files[k]).equals(Buffer.from(parts[k]))).toBe(true);
    for (const k of ["word/_rels/document.xml.rels","[Content_Types].xml"])
      expect(Buffer.from(files[k]).equals(Buffer.from(parts[k]))).toBe(true);
    const first=s=>s.match(/<w:drawing>[^]*?<\/w:drawing>/)[0];
    expect(first(xml)).toBe(first(strFromU8(parts[body])));
    return {bytes,files,xml};
  }
  async function open(bytes) {
    await load(bytes);
    await selectPicture();
    await button("그림 효과").press("Enter");
    await expect(field("본문 그림")).toHaveValue("1");
  }
  return {...ctx,download,open};
}

test("DOCX-491~495 밝기와 색상 모드의 미리보기, 선택과 재열기",async({page})=>{
  const {open,parts,body,pane,field,button,save,download,errors}=await setup(page);
  await open(zipSync(parts));
  await expect(save).toBeDisabled();
  await button("선명하게").click();
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  await button("그림 효과").press("Enter");
  await expect(field("밝기")).toHaveValue("0");
  const canvas=pane.getByRole("img",{name:"그림 효과 미리보기"}).locator("canvas");
  await expect(canvas).toBeVisible();
  const pixel=()=>canvas.evaluate(el=>Array.from(el.getContext("2d").getImageData(70,54,1,1).data));
  await expect.poll(pixel).toEqual([191,219,254,255]);
  await field("밝기").press("ArrowRight");
  await field("대비").press("ArrowLeft");
  await button("회색조").click();
  await expect.poll(async()=>new Set((await pixel()).slice(0,3)).size).toBe(1);
  await field("외부 그림자").check();
  const gray=await download();
  expect(gray.xml).toContain('<a:effectLst><a:outerShdw blurRad="76200"');
  expect(gray.xml).toContain('<a:lum bright="1000" contrast="-1000"/><a:grayscl/>');
  await open(gray.bytes);
  await expect(button("회색조")).toHaveAttribute("aria-pressed","true");
  await expect(field("대비")).toHaveValue("-1");
  await expect(field("외부 그림자 반경")).toHaveValue("6");
  await button("흑백").click();
  await field("흑백 기준").press("ArrowRight");
  await expect.poll(pixel).toEqual([255,255,255,255]);
  const bw=await download();
  expect(bw.xml).toContain('<a:biLevel thresh="51000"/>');
  expect(bw.xml).not.toContain("grayscl");
  await open(bw.bytes);
  await expect(field("흑백 기준")).toHaveValue("51");
  await button("두 가지 색").click();
  await field("어두운 색").fill("#102030");
  await field("밝은 색").fill("#ffeedd");
  const tone=await download();
  expect(tone.xml).toContain('<a:duotone><a:srgbClr val="102030"/><a:srgbClr val="FFEEDD"/></a:duotone>');
  await open(tone.bytes);
  await expect(field("어두운 색")).toHaveValue("#102030");
  await button("효과 없음").click();
  const restored=await download();
  expect(restored.xml.match(/<w:drawing>[^]*?<\/w:drawing>/g))
    .toEqual(strFromU8(parts[body]).match(/<w:drawing>[^]*?<\/w:drawing>/g));
  expect(errors).toEqual([]);
});

test("DOCX-496~500 그림 스타일과 그림자·광선·가장자리, 다른 효과 보존",async({page},info)=>{
  const {open,parts,body,pane,field,button,save,download,errors}=await setup(page);
  const original=strFromU8(parts[body]);
  const other='<a:reflection blurRad="11000"/>';
  const crop='<a:srcRect l="10000" t="0" r="5000" b="0"/>';
  const at=original.indexOf('name="두 번째 풍경"');
  const xml=original.slice(0,at)+original.slice(at).replace("<a:stretch>",crop+"<a:stretch>")
    .replace("<a:xfrm>",'<a:xfrm flipH="1">')
    .replace("</pic:spPr>",'<a:effectLst>'+other+'</a:effectLst></pic:spPr>');
  const files={...parts,[body]:strToU8(xml)};
  await open(zipSync(files));
  await button("은빛").click();
  await expect(field("내부 그림자")).toBeChecked();
  await button("변경 초기화").click();
  await expect(save).toBeDisabled();
  await button("푸른 광선").press("Enter");
  await expect(button("푸른 광선")).toHaveAttribute("aria-pressed","true");
  await expect(field("광선 반경")).toHaveValue("12");
  await field("외부 그림자").check();
  await field("내부 그림자").check();
  await field("부드러운 가장자리").check();
  await field("내부 그림자 반경").press("ArrowRight");
  const prefix="verification/ribbon-snapshots/"+info.project.name+"/docx-picture-effects";
  await expect(pane.locator("canvas")).toHaveCount(6);
  await pane.screenshot({path:prefix+".png"});
  const result=await download();
  expect(result.xml).toContain(crop);
  expect(result.xml).toContain('<a:xfrm flipH="1">');
  expect(result.xml).toContain('<a:glow rad="152400">');
  expect(result.xml).toContain('<a:innerShdw blurRad="63500"');
  expect(result.xml).toContain('<a:outerShdw blurRad="76200"');
  expect(result.xml).toContain(other+'<a:softEdge rad="63500"/>');
  expect(result.xml).toMatch(/<a:glow .*<a:innerShdw .*<a:outerShdw .*<a:reflection .*<a:softEdge /);
  const custom=result.xml.replace('dist="50800" dir="2700000"','dist="25400" dir="5400000"');
  await open(zipSync({...result.files,[body]:strToU8(custom)}));
  await expect(field("광선 반경")).toHaveValue("12");
  await expect(field("내부 그림자 반경")).toHaveValue("5");
  await expect(save).toBeDisabled();
  await field("외부 그림자 반경").press("ArrowRight");
  const edited=await download();
  expect(edited.xml).toContain('<a:outerShdw blurRad="88900" dist="25400" dir="5400000">');
  await open(edited.bytes);
  await button("세피아").click();
  await page.setViewportSize({width:360,height:820});
  expect(await pane.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
  await expect(pane.locator("canvas")).toHaveCount(6);
  await pane.screenshot({path:prefix+"-narrow.png"});
  await button("효과 없음").click();
  const reset=await download();
  expect(reset.xml).toContain("<a:effectLst>"+other+"</a:effectLst>");
  expect(reset.xml).toContain(crop);
  expect(reset.xml).not.toContain("duotone");
  await page.setViewportSize({width:1280,height:850});
  await open(zipSync({...parts,[body]:strToU8(xml.replace("<a:effectLst>"+other+"</a:effectLst>","<a:effectDag/>"))}));
  await expect(pane.getByRole("alert")).toContainText("복합 효과");
  await expect(save).toBeDisabled();
  expect(errors).toEqual([]);
});
