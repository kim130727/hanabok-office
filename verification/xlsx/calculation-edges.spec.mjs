import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,unzipSync} from "fflate";
import {sourceBytes,cases,changes} from "../office-oracle/xlsx-calculation-edges-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("XLSX-891~900 계산 오류 전파와 복구",async({page},info)=>{
  test.setTimeout(450000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  const box=page.getByTestId("xlsx-name-box");
  const bar=page.getByTestId("xlsx-formula-input");
  const button=name=>page.getByRole("button",{name,exact:true});
  async function open(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded"});
    await page.locator("input[type=file]").first().setInputFiles({name:"calculation-edges.xlsx",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",buffer:Buffer.from(bytes)});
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
  await select("B1");
  await bar.fill("=1E+308");
  await bar.press("Enter");
  await expect(hint).toContainText("숫자 범위를 초과");
  await expect(box).toHaveValue("B1");
  expect(await bar.evaluate(el=>el.selectionStart)).toBe(1);
  await page.setViewportSize({width:360,height:760});
  await expect(hint).toBeInViewport({ratio:1});
  await capture("calculation-edges-narrow");
  await page.setViewportSize({width:1440,height:900});
  await bar.press("Escape");
  for (const [i,[formula]] of cases.entries()) await enter("B"+(i+1),"="+formula);
  await select("B13");
  await bar.click();
  await expect(hint).toContainText("=A13^A14");
  await capture("calculation-edges");
  await bar.press("Escape");
  const first=await download();
  await open(first);
  for (const [row,input] of changes) await enter("A"+row,input);
  await select("B12");
  await expect(bar).toHaveValue("=B5+1");
  await capture("calculation-edges-recovered");
  const second=await download();
  for (const [stage,bytes] of [first,second].entries()) {
    const xml=strFromU8(unzipSync(bytes)["xl/worksheets/sheet1.xml"]).replaceAll("&quot;",'"');
    expect(xml).not.toContain("hanabok.xlsx.options");
    for (const [i,[formula,v1,v2]] of cases.entries()) {
      const cell=xml.split('<c r="B'+(i+1)+'"')[1]?.split("</c>")[0];
      const value=stage?v2:v1;
      expect(cell,formula).toContain("<f>"+formula+"</f><v>"+(typeof value==="boolean"?Number(value):value)+"</v>");
      if (typeof value==="string") expect(cell).toContain('t="e"');
    }
  }
  expect(errors).toEqual([]);
});
