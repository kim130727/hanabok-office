import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,unzipSync} from "fflate";
import {sourceBytes} from "../office-oracle/xlsx-structured-table-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("XLSX-1041~1050 표 구조와 참조 보존",async({page},info)=>{
  test.setTimeout(450000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  const box=page.getByTestId("xlsx-name-box");
  const bar=page.getByTestId("xlsx-formula-input");
  const button=name=>page.getByRole("button",{name,exact:true});
  async function open(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded"});
    await page.locator("input[type=file]").first().setInputFiles({name:"structured-table.xlsx",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",buffer:Buffer.from(bytes)});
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
  const dialog=page.getByRole("dialog",{name:"표 구조"});
  const mode=dialog.getByRole("combobox",{name:"표 작업"});
  const key=dialog.getByRole("combobox",{name:"대상 열"});
  const header=dialog.getByRole("textbox",{name:/새 열 이름/});
  const apply=dialog.getByRole("button",{name:"적용",exact:true});
  async function show(name) {
    await tab(name).click();
    await expect(tab(name)).toHaveAttribute("aria-selected","true");
    await select("C3");
    await expect(button("표")).toBeVisible();
    await button("표").press("Enter");
    await button("표 구조").press("Enter");
    await expect(dialog).toBeVisible();
    await expect(key).toHaveValue("1");
  }
  async function commit(action=apply) {
    const old=await bar.elementHandle();
    await action.click();
    await expect(dialog).toBeHidden({timeout:60000});
    await old.waitForElementState("hidden",{timeout:50000});
    await expect(bar).toBeEditable({timeout:90000});
  }
  await open(await sourceBytes());
  await select("G4");
  await expect(button("표")).toHaveCount(0);
  await show("Rename");
  await header.fill("item");
  await expect(dialog.getByRole("alert")).toContainText("이미 사용");
  await expect(apply).toBeDisabled();
  await header.fill("Points");
  await expect(apply).toBeEnabled();
  await capture("structured-table");
  await page.setViewportSize({width:360,height:760});
  await expect(apply).toBeInViewport({ratio:1});
  expect(await dialog.locator("fieldset").evaluate(el=>el.scrollWidth<=el.clientWidth)).toBeTruthy();
  await capture("structured-table-narrow");
  await commit();
  await page.setViewportSize({width:1440,height:900});
  await show("Custom");
  await mode.selectOption("custom");
  await dialog.getByRole("textbox",{name:"총계 수식"}).fill("=SUM(Order9[Score])*2");
  await commit();
  await show("NoFilter");
  await mode.selectOption("unfilter");
  await commit();
  await tab("Rows").click();
  await select("C6");
  await bar.fill("40");
  await bar.press("Enter");
  const saved=await download();
  await open(saved);
  await show("Rename");
  await expect(header).toHaveValue("Points");
  await mode.selectOption("delete");
  await expect(button("삭제")).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await show("Custom");
  await expect(dialog).toContainText("B2:D6");
  await mode.selectOption("average");
  await commit();
  const second=await download();
  for (const bytes of [saved,second]) {
    const parts=unzipSync(bytes);
    const table=i=>strFromU8(parts["xl/tables/table"+i+".xml"]);
    const sheet=i=>strFromU8(parts["xl/worksheets/sheet"+i+".xml"]);
    expect(table(1)).toContain('ref="B2:D6"');
    expect(table(4)).toContain('name="Points"');
    expect(sheet(11)).toContain("SUM(Order4[Points])");
    expect(table(9)).toContain('totalsRowFunction="'+(bytes===saved?"custom":"average")+'"');
    expect(table(10)).not.toContain("<autoFilter");
  }
  expect(errors).toEqual([]);
});
