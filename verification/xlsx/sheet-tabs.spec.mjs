import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,unzipSync} from "fflate";
import {sourceBytes} from "../office-oracle/xlsx-sheet-tab-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("XLSX-851~860 시트 그룹과 탭 관리",async({page},info)=>{
  test.setTimeout(450000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  const box=page.getByTestId("xlsx-name-box");
  const bar=page.getByTestId("xlsx-formula-input");
  const button=name=>page.getByRole("button",{name,exact:true});
  async function open(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded"});
    await page.locator("input[type=file]").first().setInputFiles({name:"sheet-tabs.xlsx",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",buffer:Buffer.from(bytes)});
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
  const tabs=page.getByTestId("xlsx-sheet-tabs");
  const tab=name=>tabs.getByRole("tab",{name,exact:true});
  const dialog=page.getByRole("dialog");
  const item=name=>page.getByRole("menuitem",{name,exact:true});
  const apply=dialog.getByRole("button",{name:"적용",exact:true});
  async function ready(active) {
    await expect(dialog).toBeHidden({timeout:45000});
    await expect(bar).toBeEditable({timeout:100000});
    await expect(tab(active)).toHaveAttribute("aria-selected","true");
    await expect(tab("Vault")).toHaveCount(0);
    await expect(tab("Archive")).toHaveCount(0);
  }
  await ready("North");
  await tab("North").focus();
  await page.keyboard.press("ArrowRight");
  await ready("South");
  await tab("North").click();
  await tab("West").click({modifiers:["Shift"]});
  await expect(page.getByText("시트 3개 선택",{exact:true})).toBeVisible();
  await button("그룹 해제").click();
  await tab("South").click({modifiers:["Control"]});
  await expect(page.getByText("시트 2개 선택",{exact:true})).toBeVisible();
  await expect(tab("North")).toHaveAttribute("aria-selected","true");
  await expect(button("그룹 시트 편집")).not.toHaveCSS("background-color","rgba(0, 0, 0, 0)");
  await button("그룹 시트 편집").click();
  await dialog.getByLabel("공통 셀 범위").fill("B2");
  await dialog.getByLabel("입력할 값 또는 수식").fill("8");
  await capture("sheet-tabs");
  await apply.click();
  await ready("North");
  const selected=await download();
  await open(selected);
  await ready("North");
  await expect(page.getByText("시트 2개 선택",{exact:true})).toBeVisible();
  await button("그룹 해제").click();
  await select("B2");
  await expect(bar).toHaveValue("8");
  await tab("South").click();
  await select("B2");
  await expect(bar).toHaveValue("8");
  await tab("North").click();
  await tab("South").click({button:"right"});
  await expect(item("시트 이름 변경")).toBeVisible();
  await capture("sheet-tabs-menu");
  await item("시트 이름 변경").click();
  const input=dialog.getByLabel("시트 이름",{exact:true});
  for (const invalid of ["X".repeat(32),"Bad/Name","nOrTh","vault","History"]) {
    await input.fill(invalid);
    await expect(apply).toBeDisabled();
  }
  await page.setViewportSize({width:360,height:760});
  await expect(apply).toBeInViewport({ratio:1});
  await capture("sheet-tabs-narrow");
  await page.setViewportSize({width:1440,height:900});
  await input.fill("East");
  await apply.click();
  await ready("North");
  await expect(tab("East")).toBeVisible();
  await tab("North").focus();
  await page.keyboard.press("Shift+F10");
  await expect(item("시트 이름 변경")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(item("시트 복제")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(dialog).toContainText("North (3)");
  await apply.click();
  await ready("North (3)");
  const first=await download();
  await open(first);
  await ready("North (3)");
  await tab("North").click();
  await enter("B2","14");
  const second=await download();
  for (const [bytes,score] of [[first,16],[second,22]]) {
    const parts=unzipSync(bytes);
    const book=strFromU8(parts["xl/workbook.xml"]);
    expect(book).toMatch(/<sheet\b(?=[^>]*name="Vault")(?=[^>]*state="veryHidden")/);
    expect(book).toMatch(/<sheet\b(?=[^>]*name="Archive")(?=[^>]*state="hidden")/);
    expect(strFromU8(parts["xl/worksheets/sheet5.xml"])).toContain("<f>North!B2+East!B2</f><v>"+score+"</v>");
    expect(strFromU8(parts["xl/worksheets/sheet7.xml"])).toContain("<f>A1+B2</f><v>18</v>");
  }
  await open(await sourceBytes(true));
  await ready("North");
  await tab("North").click({button:"right"});
  await expect(item("시트 삭제")).toBeDisabled();
  await expect(dialog).toContainText("마지막 가시 시트");
  await page.keyboard.press("Escape");
  await ready("North");
  expect(errors).toEqual([]);
});
