import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,unzipSync,zipSync} from "fflate";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";
import {pictureFixture} from "./picture-fixture.mjs";

async function setup(page) {
  const ctx=await pictureFixture(page,"그림 서식","서식 사본 저장");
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
    return {bytes,files,xml};
  }
  async function open(bytes) {
    await load(bytes);
    await selectPicture();
    await button("그림 서식").press("Enter");
    await expect(field("본문 그림")).toHaveValue("1");
  }
  return {...ctx,download,open};
}

test("DOCX-486~490 선택한 그림 반전·자르기와 재설정, 공유 원본 유지",async({page},info)=>{
  const {open,parts,body,pane,field,button,save,download,errors}=await setup(page);
  const original=strFromU8(parts[body]);
  await open(zipSync(parts));
  await button("가로 반전").click();
  await page.keyboard.press("Escape");
  await expect(pane).toHaveCount(0);
  await button("그림 서식").press("Enter");
  await expect(save).toBeDisabled();
  await button("가로 반전").click();
  await button("세로 반전").click();
  await field("왼쪽 자르기").fill("80");
  await field("오른쪽 자르기").fill("20");
  await expect(save).toBeDisabled();
  await expect(pane.getByRole("alert")).toContainText("합");
  await field("왼쪽 자르기").fill("12.345");
  await field("위쪽 자르기").fill("8");
  await field("아래쪽 자르기").fill("4");
  await expect(pane.getByRole("img",{name:"그림 서식 미리보기"})).toBeVisible();
  const prefix="verification/ribbon-snapshots/"+info.project.name+"/docx-picture-format";
  await pane.screenshot({path:prefix+".png"});
  const result=await download();
  expect(result.xml).toContain('<a:srcRect l="12345" r="20000" t="8000" b="4000"/>');
  expect(result.xml).toContain('<a:xfrm flipH="1" flipV="1">');
  const drawings=xml=>xml.match(/<w:drawing>[^]*?<\/w:drawing>/g);
  const cleaned=result.xml.replace(/<a:srcRect [^>]+\/>/,"").replace(' flipH="1" flipV="1"',"");
  expect(drawings(cleaned)).toEqual(drawings(original));
  expect(result.xml.indexOf("flipH")).toBeGreaterThan(result.xml.indexOf("두 번째 풍경"));
  for (const k of ["word/_rels/document.xml.rels","[Content_Types].xml"])
    expect(Buffer.from(result.files[k]).equals(Buffer.from(parts[k]))).toBe(true);
  await open(result.bytes);
  await expect(field("왼쪽 자르기")).toHaveValue("12.345");
  await expect(button("세로 반전")).toHaveAttribute("aria-pressed","true");
  await page.setViewportSize({width:360,height:800});
  expect(await pane.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
  await pane.screenshot({path:prefix+"-narrow.png"});
  await button("그림 재설정").click();
  const restored=await download();
  expect(restored.xml).not.toContain("srcRect");
  expect(restored.xml).not.toContain("flipH");
  expect(restored.xml).not.toContain("flipV");
  expect(errors).toEqual([]);
});

test("DOCX-481~485 다섯 형식 삽입과 PNG 대체 표시, 원본과 관계 보존",async({page})=>{
  const {load,parts,field,button,pane,save,download,errors}=await setup(page);
  await load(zipSync(parts));
  await button("삽입").click();
  const png=Buffer.from(parts["word/media/wrap.png"]);
  const jpeg=Buffer.from(await page.evaluate(()=>document.createElement("canvas").toDataURL("image/jpeg").split(",")[1]),"base64");
  const gif=Buffer.from("R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==","base64");
  const svg=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="40"><rect width="50" height="40" fill="blue"/></svg>');
  const emf=Buffer.alloc(108);
  for (const [key,value] of [[0,1],[4,88],[16,180],[20,120],[32,4763],[36,3175],[44,65536],[48,108],[52,2],[56,1],[72,180],[76,120],[80,48],[84,32],[88,14],[92,20],[104,20]])
    emf.writeUInt32LE(value,key);
  emf.write(" EMF",40);
  const file=(name,buffer)=>({name,mimeType:"application/octet-stream",buffer});
  const copies=[];
  for (const [kind,data] of Object.entries({png,jpeg,gif,emf,svg})) {
    await button("그림 파일 삽입").press("Enter");
    if (kind==="png") {
      await field("그림 파일").setInputFiles(file("bad.svg",Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>')));
      await expect(pane.getByRole("alert")).toContainText("스크립트");
      await expect(save).toBeDisabled();
    }
    await field("그림 파일").setInputFiles(file("test."+kind,data));
    if (kind==="emf") {
      await expect(field("표시용 PNG")).toBeVisible();
      await expect(save).toBeDisabled();
      await field("표시용 PNG").setInputFiles(file("fallback.png",png));
    }
    await expect(pane.getByRole("img",{name:"그림 서식 미리보기"})).toBeVisible();
    const {bytes,xml,files}=await download();
    if (kind==="svg"||kind==="emf") copies.push(bytes);
    expect(Buffer.from(files["word/media/hb1."+kind]).equals(data)).toBe(true);
    expect(strFromU8(files["word/_rels/document.xml.rels"])).toContain("media/hb1."+kind);
    expect(strFromU8(files["[Content_Types].xml"])).toContain("/word/media/hb1."+kind);
    if (["svg","gif","emf"].includes(kind)) {
      expect(xml).toContain(kind==="svg"?"asvg:svgBlip":"a14:imgLayer");
      expect(xml).toContain('r:embed="rIdHb2"');
      expect(files["word/media/hb2.png"].slice(0,8)).toEqual(new Uint8Array(png.slice(0,8)));
    } else expect(xml).toContain('r:embed="rIdHb1"');
  }
  for (const bytes of copies) {
    await load(bytes);
    await button("삽입").click();
    await button("그림 파일 삽입").click();
    await button("본문 그림 편집").click();
    await expect(field("본문 그림").locator("option")).toHaveCount(4);
    await field("본문 그림").selectOption("2");
    await expect(pane.getByRole("img",{name:"그림 서식 미리보기"})).toBeVisible();
    await button("새 그림 삽입").click();
    await field("그림 파일").setInputFiles(file("additional.png",png));
    await expect(save).toBeEnabled();
    const added=await download();
    expect(Buffer.from(added.files["word/media/hb3.png"]).equals(png)).toBe(true);
    expect(Buffer.from(added.files["word/media/hb2.png"]).equals(Buffer.from(unzipSync(bytes)["word/media/hb2.png"]))).toBe(true);
  }
  expect(errors).toEqual([]);
});
