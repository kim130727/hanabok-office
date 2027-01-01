import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,unzipSync} from "fflate";
import {sourceBytes} from "../office-oracle/xlsx-spill-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("XLSX-921~930 스필 범위와 입력 제한",async({page},info)=>{
  test.setTimeout(450000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  const box=page.getByTestId("xlsx-name-box");
  const bar=page.getByTestId("xlsx-formula-input");
  const button=name=>page.getByRole("button",{name,exact:true});
  async function open(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded"});
    await page.locator("input[type=file]").first().setInputFiles({name:"spill.xlsx",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",buffer:Buffer.from(bytes)});
    await page.getByTestId("xlsx-scroll").locator("canvas[data-painted-sheet]").waitFor({timeout:110000});
    await expect(bar).toBeEditable();
  }
  async function select(address) {
    await box.fill(address);
    await box.press("Enter");
    await expect(box).toHaveValue(address);
  }
  async function enter(address,input) {
    await select(address);
    await bar.click();
    await bar.fill(input);
    await bar.press("Enter");
    await expect(box).not.toHaveValue(address);
  }
  async function download() {
    if (!await button("편집본 저장").isVisible()) await button("파일").click();
    const pending=page.waitForEvent("download");
    await button("편집본 저장").click();
    const bytes=await readFile(await (await pending).path());
    expect(inspectOoxmlPackage(bytes,"xlsx").errors).toEqual([]);
    return bytes;
  }
  const capture=async name=>{
    await page.screenshot({path:"verification/ribbon-snapshots/"+info.project.name+"/xlsx-"+name+".png",animations:"disabled"});
  };
  const hint=page.getByTestId("xlsx-syntax-hint");
  async function reject(address,input,message) {
    await select(address);
    await bar.click();
    await bar.fill(input);
    await bar.press("Enter");
    await expect(hint).toContainText(message,{timeout:35000});
  }
  await open(await sourceBytes());
  await reject("B2","100","스필 결과");
  await capture("spill");
  await page.keyboard.press("Escape");
  await reject("H1","1","레거시");
  await page.keyboard.press("Escape");
  await reject("J2","=SEQUENCE(2,1)","병합");
  await page.setViewportSize({width:360,height:760});
  await expect(hint).toBeInViewport();
  await capture("spill-narrow");
  await page.keyboard.press("Escape");
  await page.setViewportSize({width:1440,height:900});
  await reject("M2","=SEQUENCE(2,1)","표 내부");
  await page.keyboard.press("Escape");
  await select("B1");
  const old=await bar.elementHandle();
  await bar.click();
  await bar.fill("=SEQUENCE(4,1,10,2)");
  await bar.press("Enter");
  await old.waitForElementState("hidden",{timeout:60000});
  await expect(bar).toBeEditable({timeout:90000});
  await select("B4");
  await expect(bar).toHaveValue("16");
  await enter("F2","=@A1:A3");
  await enter("G1","=SUM(B1#)");
  const saved=await download();
  const xml=strFromU8(unzipSync(saved)["xl/worksheets/sheet1.xml"]);
  expect(xml).toContain('ref="B1:B4"');
  expect(xml).toContain('cm="1"');
  expect(xml).toContain("<f>_xlfn.SINGLE(A1:A3)</f><v>8</v>");
  expect(xml.match(/ANCHORARRAY\(B1\)\)<\/f><v>52<\/v>/g)).toHaveLength(2);
  expect(xml).not.toContain("hanabok.xlsx.spill");
  await open(saved);
  await reject("B4","8","스필 결과");
  expect(errors).toEqual([]);
});
