import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,unzipSync} from "fflate";
import {sourceBytes} from "../office-oracle/xlsx-sort-details-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("XLSX-1011~1020 정렬 상세 적용과 보존",async({page},info)=>{
  test.setTimeout(450000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  const box=page.getByTestId("xlsx-name-box");
  const bar=page.getByTestId("xlsx-formula-input");
  const button=name=>page.getByRole("button",{name,exact:true});
  async function open(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded"});
    await page.locator("input[type=file]").first().setInputFiles({name:"sort-details.xlsx",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",buffer:Buffer.from(bytes)});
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
  const dialog=page.getByRole("dialog",{name:"정렬 상세"});
  const apply=dialog.getByRole("button",{name:"적용",exact:true});
  const range=dialog.getByRole("textbox",{name:"정렬 범위"});
  const mode=dialog.getByRole("combobox",{name:"정렬 기준"});
  async function show(name) {
    await tab(name).click();
    await expect(tab(name)).toHaveAttribute("aria-selected","true");
    await select("A1");
    await button("데이터").press("Enter");
    await button("정렬 상세").press("Enter");
    await expect(range).toBeFocused();
    await range.fill("A1:C6");
  }
  async function commit() {
    const old=await bar.elementHandle();
    await apply.click();
    await expect(dialog).toBeHidden({timeout:55000});
    await old.waitForElementState("hidden",{timeout:50000});
    await expect(bar).toBeEditable({timeout:90000});
  }
  await open(await sourceBytes());
  await select("A1");
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("Shift+ArrowRight");
  await button("데이터").press("Enter");
  await button("정렬 옵션").press("ArrowDown");
  await expect(button("셀 색상 정렬")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(range).toBeFocused();
  await expect(range).toHaveValue("A1:C1");
  await expect(mode).toHaveValue("cellColor");
  await range.fill("A1:C6");
  const sample=dialog.getByRole("textbox",{name:/기준 셀/});
  await sample.fill("B3");
  await expect(dialog.getByRole("alert")).toContainText("기준 셀");
  await expect(apply).toBeDisabled();
  await sample.fill("A3");
  await expect(dialog).toContainText("정렬 키 A2:A6");
  await commit();
  await show("Number");
  await dialog.getByRole("checkbox",{name:"숫자 문자열을 숫자로"}).check();
  await expect(apply).toBeEnabled();
  await capture("sort-details");
  await page.setViewportSize({width:360,height:760});
  await expect(apply).toBeInViewport({ratio:1});
  expect(await dialog.locator("fieldset").evaluate(el=>el.scrollWidth<=el.clientWidth)).toBeTruthy();
  await capture("sort-details-narrow");
  await commit();
  await page.setViewportSize({width:1440,height:900});
  await show("Across");
  await range.fill("A1:F2");
  await dialog.getByRole("combobox",{name:"정렬 방향"}).selectOption("across");
  await expect(dialog).toContainText("정렬 키 B1:F1");
  await commit();
  const saved=await download();
  await open(saved);
  await show("Merged");
  await apply.click();
  await expect(dialog.getByRole("alert")).toContainText("병합");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  const second=await download();
  for (const bytes of [saved,second]) {
    const parts=unzipSync(bytes);
    const sheet=i=>strFromU8(parts["xl/worksheets/sheet"+i+".xml"]);
    expect(sheet(1)).toContain('sortBy="cellColor"');
    expect(sheet(1)).toContain("<f>B2*10+$E$1</f><v>21</v>");
    expect(sheet(1)).toMatch(/<row r="4"[^>]*hidden="1"/);
    expect(sheet(7)).toMatch(/<c r="B2"[^>]*><v>5<\/v>/);
    expect(sheet(5)).toContain('columnSort="1"');
    expect(sheet(5)).toMatch(/<c r="B2"[^>]*><v>2<\/v>/);
    expect(sheet(10)).toContain('mergeCell ref="A2:A3"');
  }
  expect(errors).toEqual([]);
});
