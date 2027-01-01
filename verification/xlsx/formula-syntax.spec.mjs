import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,unzipSync} from "fflate";
import {sourceBytes,cases} from "../office-oracle/xlsx-formula-syntax-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("XLSX-871~880 수식 입력과 오류 위치",async({page},info)=>{
  test.setTimeout(450000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  const box=page.getByTestId("xlsx-name-box");
  const bar=page.getByTestId("xlsx-formula-input");
  const button=name=>page.getByRole("button",{name,exact:true});
  async function open(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded"});
    await page.locator("input[type=file]").first().setInputFiles({name:"formula-syntax.xlsx",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",buffer:Buffer.from(bytes)});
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
  await open(await sourceBytes());
  const hint=page.getByTestId("xlsx-syntax-hint");
  await select("D1");
  await bar.click();
  for (const [,,,bad,offset] of cases.slice(0,10)) {
    await bar.fill(bad);
    await bar.press("Enter");
    await expect(hint).toContainText((offset+1)+"번째 위치");
    await expect(bar).toBeFocused();
    await expect(box).toHaveValue("D1");
    expect(await bar.evaluate(el=>el.selectionStart)).toBe(offset);
  }
  await capture("formula-syntax");
  await page.setViewportSize({width:360,height:760});
  await expect(hint).toBeInViewport({ratio:1});
  await capture("formula-syntax-narrow");
  await page.setViewportSize({width:1440,height:900});
  await bar.press("Escape");
  await expect(hint).toBeHidden();
  for (const [i,[expression]] of cases.entries()) await enter("D"+(i+1),"="+expression);
  await select("D6");
  await bar.click();
  await expect(hint).toContainText("="+cases[5][0]);
  await capture("formula-syntax-intersection");
  await bar.press("Escape");
  const first=await download();
  await open(first);
  await select("D9");
  await expect(bar).toHaveValue("="+cases[8][0]);
  await enter("A1","5");
  const second=await download();
  for (const [stage,bytes] of [first,second].entries()) {
    const xml=strFromU8(unzipSync(bytes)["xl/worksheets/sheet1.xml"])
      .replaceAll("&quot;",'"').replaceAll("&apos;","'").replaceAll("&amp;","&");
    expect(xml).not.toContain("hanabok.xlsx.intersect");
    for (const [formula,v1,v2] of cases)
      expect(xml).toContain("<f>"+formula+"</f><v>"+(stage?v2:v1)+"</v>");
  }
  expect(errors).toEqual([]);
});
