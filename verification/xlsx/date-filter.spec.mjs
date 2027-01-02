import {test,expect} from "@playwright/test";
import {readFile} from "node:fs/promises";
import {strFromU8,unzipSync} from "fflate";
import {sourceBytes} from "../office-oracle/xlsx-date-filter-cases.mjs";
import {inspectOoxmlPackage} from "../../src/adapters/office/ooxmlPackage.js";

test("XLSX-1031~1040 날짜 필터 적용과 재적용, 독립 해제와 복사",async({page},info)=>{
  test.setTimeout(450000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route(/^https?:/,route=>new URL(route.request().url()).hostname==="127.0.0.1"?route.continue():route.abort());
  const box=page.getByTestId("xlsx-name-box");
  const bar=page.getByTestId("xlsx-formula-input");
  const button=name=>page.getByRole("button",{name,exact:true});
  async function open(bytes) {
    await page.goto("/",{waitUntil:"domcontentloaded"});
    await page.locator("input[type=file]").first().setInputFiles({name:"date-filter.xlsx",mimeType:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",buffer:Buffer.from(bytes)});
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
    await button("날짜 필터 옵션").press("ArrowDown");
    await expect(button("오늘")).toBeFocused();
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
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,"clipboard",{value:{writeText:async text=>{window.copied=text;}}});
  });
  await open(await sourceBytes());
  await show("Groups","날짜 그룹 트리");
  await expect(mode).toHaveValue("dateGroup");
  await range.fill("B1:D8");
  await key.fill("C");
  await expect(apply).toBeDisabled();
  const check=id=>dialog.getByRole("checkbox",{name:id,exact:true});
  await check("2024").press("Space");
  await expect(check("2024")).toBeChecked();
  await dialog.locator("summary").getByText("2025년").locator("..").press("Enter");
  await check("2025-02").check();
  await dialog.locator("summary").getByText("2026년").locator("..").press("Enter");
  await check("2026-03").locator("../..").press("Enter");
  await check("2026-03-10").check();
  await expect(apply).toBeEnabled();
  await capture("date-filter");
  await page.setViewportSize({width:360,height:760});
  await expect(apply).toBeInViewport({ratio:1});
  expect(await dialog.locator("fieldset").evaluate(el=>el.scrollWidth<=el.clientWidth)).toBeTruthy();
  await capture("date-filter-narrow");
  await commit();
  await page.setViewportSize({width:1440,height:900});
  // Narrow the date results by a second column before saving.
  await show("Groups","이번 주");
  await mode.selectOption("and");
  await key.fill("B");
  await dialog.getByRole("textbox",{name:"비교값 1"}).fill("1");
  await dialog.getByRole("textbox",{name:"비교값 2"}).fill("5");
  await commit();
  await show("Today","오늘");
  await range.fill("B1:D8");
  await key.fill("C");
  await commit();
  const saved=await download();
  await open(saved);
  await show("Groups","필터 재적용");
  await expect(range).toHaveValue("B1:D8");
  await expect(key).toBeDisabled();
  await commit();
  await show("Groups","이 열 필터 해제");
  await key.fill("B");
  await commit(dialog.getByRole("button",{name:"해제",exact:true}));
  await show("Groups","필터된 영역 복사");
  await dialog.getByRole("button",{name:"복사",exact:true}).click();
  await expect(dialog).toBeHidden();
  expect(await page.evaluate(()=>window.copied)).toBe("Item\tDate\tNote\r\n1\t2024-02-29\tRow 2\r\n2\t2024-12-31\tRow 3\r\n4\t2025-02-01\tRow 5\r\n6\t2026-03-10\tRow 7");
  await show("Groups","이 열 필터 해제");
  await commit(dialog.getByRole("button",{name:"해제",exact:true}));
  await show("Today","이번 주");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  const second=await download();
  for (const bytes of [saved,second]) {
    const parts=unzipSync(bytes);
    const sheet=i=>strFromU8(parts["xl/worksheets/sheet"+i+".xml"]);
    const hidden=i=>[...sheet(i).matchAll(/<row r="(\d+)"[^>]*hidden="1"/g)].map(m=>Number(m[1]));
    expect(hidden(7)).toEqual(bytes===saved?[4,6,7,8]:[]);
    expect(hidden(1)).toEqual([2,6,7,8]);
    expect(sheet(1)).toContain('dynamicFilter type="today"');
    expect(sheet(7).includes('<customFilters and="1">')).toBe(bytes===saved);
    expect(sheet(7).includes("dateGroupItem")).toBe(bytes===saved);
  }
  expect(errors).toEqual([]);
});
