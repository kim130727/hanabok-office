import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,unzipSync} from "fflate";
import {sourceBytes} from "../office-oracle/xlsx-filter-criteria-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("XLSX-1021~1030 고급 필터 적용과 보존",async({page},info)=>{
  test.setTimeout(450000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  const box=page.getByTestId("xlsx-name-box");
  const bar=page.getByTestId("xlsx-formula-input");
  const button=name=>page.getByRole("button",{name,exact:true});
  async function open(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded"});
    await page.locator("input[type=file]").first().setInputFiles({name:"filter-criteria.xlsx",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",buffer:Buffer.from(bytes)});
    await page.getByTestId("xlsx-scroll").locator("canvas[data-painted-sheet]").waitFor({timeout:110000});
    await expect(bar).toBeEditable();
  }
  async function select(address) {
    await box.fill(address);
    await box.press("Enter");
    await expect(box).toHaveValue(address);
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
  const tab=name=>page.getByTestId("xlsx-sheet-tabs").getByRole("tab",{name,exact:true});
  const dialog=page.getByRole("dialog",{name:"고급 필터"});
  const apply=dialog.getByRole("button",{name:"적용",exact:true});
  const range=dialog.getByRole("textbox",{name:/필터 범위/});
  const key=dialog.getByRole("textbox",{name:"기준 열"});
  const mode=dialog.getByRole("combobox",{name:"필터 방식"});
  async function show(name,label) {
    await tab(name).click();
    await expect(tab(name)).toHaveAttribute("aria-selected","true");
    await select("C1");
    await button("데이터").press("Enter");
    await button("고급 필터 옵션").press("ArrowDown");
    await expect(button("빈 셀")).toBeFocused();
    await button(label).press("Enter");
    await expect(range).toBeFocused();
  }
  async function commit(action=apply) {
    const old=await bar.elementHandle();
    await action.click();
    await expect(dialog).toBeHidden({timeout:55000});
    await old.waitForElementState("hidden",{timeout:50000});
    await expect(bar).toBeEditable({timeout:90000});
  }
  await open(await sourceBytes());
  await show("Both","두 조건 모두 (AND)");
  await expect(mode).toHaveValue("and");
  await expect(range).toHaveValue("C1");
  await range.fill("B1:D8");
  await key.fill("A");
  await dialog.getByRole("textbox",{name:"비교값 1"}).fill("20");
  await dialog.getByRole("textbox",{name:"비교값 2"}).fill("50");
  await expect(dialog.getByRole("alert")).toContainText("범위 밖");
  await expect(apply).toBeDisabled();
  await key.fill("C");
  await expect(dialog).toContainText("C2:C8 · 데이터 7행");
  await capture("filter-criteria");
  await page.setViewportSize({width:360,height:760});
  await expect(apply).toBeInViewport({ratio:1});
  expect(await dialog.locator("fieldset").evaluate(el=>el.scrollWidth<=el.clientWidth)).toBeTruthy();
  await capture("filter-criteria-narrow");
  await commit();
  await page.setViewportSize({width:1440,height:900});
  await show("Top","상위 N개");
  await range.fill("B1:D8");
  await key.fill("C");
  await dialog.getByRole("spinbutton").fill("2");
  await commit();
  await show("Color","셀 색");
  await range.fill("B1:D8");
  await key.fill("C");
  await dialog.getByRole("textbox",{name:"기준 셀"}).fill("C3");
  await commit();
  const saved=await download();
  await open(saved);
  await show("Both","고급 필터 해제");
  await expect(range).toHaveValue("B1:D8");
  await commit(dialog.getByRole("button",{name:"해제",exact:true}));
  await show("Top","상위 백분율");
  await expect(range).toHaveValue("B1:D8");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  const second=await download();
  for (const bytes of [saved,second]) {
    const parts=unzipSync(bytes);
    const sheet=i=>strFromU8(parts["xl/worksheets/sheet"+i+".xml"]);
    const hidden=i=>[...sheet(i).matchAll(/<row r="(\d+)"[^>]*hidden="1"/g)].map(m=>Number(m[1]));
    expect(hidden(3)).toEqual(bytes===saved?[2,6,7,8]:[]);
    expect(hidden(5)).toEqual([2,3,4,5]);
    expect(hidden(9)).toEqual([2,4,5,6,8]);
    expect(sheet(3).includes('<customFilters and="1">')).toBe(bytes===saved);
    expect(sheet(5)).toContain('filterVal="50"');
    expect(sheet(9)).toContain('<colorFilter');
  }
  expect(errors).toEqual([]);
});
